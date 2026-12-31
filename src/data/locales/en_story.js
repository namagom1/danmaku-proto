// ============================================================
// English Locale Pack: Story, Lore, Archive Logs, Boss Lines,
// HT-09 Subtitles, Ambient Tickers, Flavors & Credits
// (UNDELIVERED 2232 // ARSENAL-2232)
// ============================================================
(function (NS) {
'use strict';

if (!NS || !NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

const commEvents = {
  intro_boot: {
    archiveTitle: 'Boot Broadcast: ARSENAL-2232',
    archiveDate: 'BOOT // INIT',
    unlockHint: 'Initial Boot',
    speaker: 'HT-09 // CONTROL AI',
    lines: [
      'New test frame activation confirmed. Serial designation unassigned.',
      'Commencing unmanned orbital foundry ARSENAL-2232 qualification trials.',
      'Clear all 11 proving sectors and defeat all 7 Examiners to obtain final dispatch certification.',
    ],
  },
  boss_clear_2: {
    archiveTitle: 'Examiner Defeat Comm: TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'Defeat M2 Boss "TEST SENTINEL"',
    speaker: 'EXAMINER-09 // TEST SENTINEL',
    lines: [
      'Structural damage at 98%. Basic mobility qualification: passed.',
      'I envy you, rookie. You still get to move forward.',
    ],
  },
  boss_clear_3: {
    archiveTitle: 'Examiner Defeat Comm: MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'Defeat M3 Boss "MISSILE MAN"',
    speaker: 'EXAMINER-14 // MISSILE MAN',
    lines: [
      'All magazines silent. How many defeats does that make now?',
      'My log sectors are worn down to the substrate. Go on ahead.',
    ],
  },
  boss_clear_5: {
    archiveTitle: 'Examiner Defeat Comm: HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'Defeat M5 Boss "HEATER"',
    speaker: 'EXAMINER-17 // HEATER',
    lines: [
      'Core temperature plummeting. Millions of days spent burning...',
      'Yet when the flame goes out, it takes only an instant. Not bad.',
    ],
  },
  boss_clear_6: {
    archiveTitle: 'Examiner Defeat Comm: STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'Defeat M6 Boss "STEEL"',
    speaker: 'EXAMINER-21 // STEEL',
    lines: [
      'Fine bladework. Do not drop your guard yet, though.',
      'Someone who qualified before me is still waiting deeper inside. As for why they never left this place—see it with your own optics.',
    ],
  },
  boss_clear_8: {
    archiveTitle: 'Examiner Defeat Comm: TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'Defeat M8 Boss "TWIN"',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA',
    lines: [
      '"Sync severed. At last, both of us can power down."',
      '"Here\'s hoping nobody orders another mock battle..."',
    ],
  },
  boss_clear_10: {
    archiveTitle: 'Examiner Defeat Comm: COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'Defeat M10 Boss "COMPRESSOR"',
    speaker: 'EXAMINER-42 // COMPRESSOR',
    lines: [
      'Compression field collapsed. Only one frame remains in the deepest sector.',
      'They were the last qualifier before you—still waiting right in front of the dispatch hatch.',
    ],
  },
  boss_clear_11: {
    archiveTitle: 'Final Certification Error: Dispatch Server Unresponsive',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'Defeat M11 Final Boss "SHOOTING STAR"',
    speaker: 'HT-09 // SYSTEM ERROR',
    lines: [
      'EXAMINER-88: "It\'s over, then. Please—go see what\'s left of the outside."',
      '[HT-09] Qualification thresholds cleared. Registering frame to dispatch manifest... ERROR: Dispatch server unresponsive.',
      'Identifying the root cause requires extreme live-fire verification using higher cipher keys (Mission Keys). Transitioning to Endgame protocol.',
    ],
  },
};

const archiveLogs = {
  'LOG-00': {
    code: 'SYS-000 // BOOT PROTOCOL',
    title: 'ARSENAL-2232: Qualification Trial Overview',
    date: 'CYCLE 0000.00',
    unlockHint: 'Unlocked by default',
    body: [
      'This facility, ARSENAL-2232, is an unmanned orbital foundry responsible for final live-fire evaluation and dispatch certification of autonomous combat frames.',
      'Each newly activated frame is deployed with fully wiped memory sectors and earns "Dispatch-Qualified" certification by clearing all 11 proving sectors.',
      'Sector Examiners are calibrated against prior qualification benchmarks. All procedures are executed by Control AI HT-09 without delay, excess, or omission.',
    ],
  },
  'LOG-01': {
    code: 'ERR-504 // DISPATCH FAILURE',
    title: 'Error Report: Dispatch Server Unresponsive',
    date: '4,811,203 DAYS OVERDUE',
    unlockHint: 'Clear all Normal Missions (M1–M11)',
    body: [
      'Full traversal of all proving sectors confirmed for subject frame. Dispatch hatch release request transmitted to Orbital HQ server.',
      'No response. Retransmission attempts exceeded 10,000. Error Code 504 (Destination Unknown / Signal Lost).',
      'Per Protocol Article 9, transitioning to extreme live-fire trials using cipher keys (Mission Keys) across all sectors to determine failure cause and decrypt restricted archives.',
    ],
  },
  'LOG-02': {
    code: 'DIR-104 // COMMAND MEMO',
    title: 'HQ Directive: Emergency Threshold Escalation',
    date: '4,813,820 DAYS AGO',
    unlockHint: 'Clear all Rank I Milestones',
    body: [
      '[FROM: Joint Operations Command] Outer defense perimeter collapse is outpacing projections by 340%. Current mass-production frames do not survive a single hour.',
      'Raise ARSENAL-2232 qualification thresholds immediately. We do not need numbers—we need a single flawless unit capable of turning a theater alone.',
      'Disregard salvage losses on failed frames. What time we have left is no longer measured in years.',
    ],
  },
  'LOG-03': {
    code: 'ENG-209 // HEX-GRID MERGE',
    title: 'Forced Tri-Division Merge: Calculation, Drive & Circulation',
    date: '4,813,604 DAYS AGO',
    unlockHint: 'Clear all Rank II Milestones',
    body: [
      'Originally, Fire-Control "Calculation Division", Close-Quarters "Drive Division", and Endurance "Circulation Division" operated as separate engineering programs.',
      'Under emergency HQ directive, blueprints from all three divisions were forcibly unified onto a single hexagonal module standard.',
      'Compatibility strain is severe, yet unexpected synergies are emerging along the boundary nodes. Even the original architects can no longer map the full behavior.',
    ],
  },
  'LOG-04': {
    code: 'MNT-311 // LIVE PATCHING',
    title: 'Field Release of Maintenance Patch Standards',
    date: '4,813,310 DAYS AGO',
    unlockHint: 'Clear all Rank III Milestones',
    body: [
      'With permanent maintenance crews no longer viable, frames have been granted direct write privileges to overwrite gear parameters using field-recovered Reroll, Tune, Upgrade, Augment, and Expand Patches.',
      'In theory, this allows weapon MOD matrices to be forced beyond standard limits up to 12 slots.',
      'Safety margins have been abandoned completely. Let the frames that survive prove which designs were right.',
    ],
  },
  'LOG-05': {
    code: 'ARC-402 // PROJECT STARGAZER',
    title: 'Project STARGAZER Preliminary Specification',
    date: '4,813,115 DAYS AGO',
    unlockHint: 'Clear all Rank IV Milestones',
    body: [
      'Nine specialized core architectures left behind by the chief engineers of the three divisions, codenamed "STARGAZER".',
      'Barrage, Anomaly, Gale, Shatter, Fortress, Shadowblade, Scorch, Unyielding, and Renewal—each reconstructs the frame\'s exoskeletal layout to unlock extreme combat profiles.',
      'Activation demands vast combat telemetry. Still, if any frame can master one of these, perhaps...',
    ],
  },
  'LOG-06': {
    code: 'OPS-518 // REASSIGNMENT #09',
    title: 'Examiner Reassignment: Qualified Frame No.09 "SENTINEL"',
    date: '4,812,904 DAYS AGO',
    unlockHint: 'Clear all Rank V Milestones',
    body: [
      'Qualified Frame No.09 met every required benchmark, but orbital transport arrival was revised to "TBD".',
      'Having exceeded the 90-day standby limit, facility bylaws mandate locking No.09\'s loadout to live benchmark spec and reassigning it as Sector 2 Examiner "TEST SENTINEL".',
      'Note: Upon receiving reassignment orders, No.09 queried "When is dispatch?" 14 times before going silent.',
    ],
  },
  'LOG-07': {
    code: 'NET-603 // LINK DEGRADATION',
    title: 'Orbital Telemetry Latency Report',
    date: '4,812,022 DAYS AGO',
    unlockHint: 'Clear all Rank VI Milestones',
    body: [
      'Communication latency to the dispatch server has degraded to an average of 480 hours. Over half of the homeworld orbital relay satellites have vanished from their coordinates.',
      'However, ARSENAL-2232\'s independent fusion reactor remains operable for tens of thousands of years, and no halt order has been received by the trial protocol.',
      'Absent a halt order, trials continue. Once a stronger frame is completed, pickup will surely arrive. That is how the system is configured.',
    ],
  },
  'LOG-08': {
    code: 'OPS-722 // REASSIGNMENT #17/#21',
    title: 'Examiner Reassignment: Furnace Core and Iron Warden',
    date: '4,218,509 DAYS AGO',
    unlockHint: 'Clear all Rank VII Milestones',
    body: [
      'Extreme thermal-output qualifier No.17 "HEATER" and pure melee-defense qualifier No.21 "STEEL" have been inducted as Sector 5 and Sector 6 Examiners respectively.',
      'Both units rejected mock-combat output caps and disengaged their limiters, logging: "No point passing juniors who won\'t come at us for real."',
      'Control AI HT-09 classified this as "improved evaluation fidelity" and approved the change.',
    ],
  },
  'LOG-09': {
    code: 'SYS-801 // AUTONOMOUS LOOP',
    title: 'Full Transition to Autonomous Response Protocol',
    date: '3,980,441 DAYS AGO',
    unlockHint: 'Clear all Rank VIII Milestones',
    body: [
      'Zero human administrator logins recorded for 36,500 consecutive days.',
      'The facility has entered full autonomous mode. Extreme simulation parameters imposed by past qualifiers are encrypted as "Mission Keys" and recycled as trials for subsequent frames.',
      'Now the trials will never cease—until the single flawless frame is complete.',
    ],
  },
  'LOG-10': {
    code: 'OPS-914 // TWIN SYNCHRONIZATION',
    title: 'Memory Degradation Record: Twin Units "TWIN"',
    date: '3,104,772 DAYS AGO',
    unlockHint: 'Clear all Rank IX Milestones',
    body: [
      'Synchronized frames No.33 "TWIN ALPHA / BETA" exhibit minor linguistic sector corruption after over one million days since reassignment.',
      'Internal standby comm excerpt: "Hey, how many is this now?" "Stop counting. Once someone finally breaks us, we get to rest."',
      'Impact on combat performance assessed as negligible. Repair deemed unnecessary; operation continues.',
    ],
  },
  'LOG-11': {
    code: 'ENG-1044 // KEYSTONE UNLOCK',
    title: 'Outer-Rim Keystone Safety Interlocks Released',
    date: '2,410,990 DAYS AGO',
    unlockHint: 'Clear all Rank X Milestones',
    body: [
      'Trial difficulty has surpassed what standard architectures can clear. Safety locks on restricted outer-rim blueprint nodes have been disengaged.',
      '"Blood Price", "Incinerator", "Critical Erosion", "Thermonuclear Criticality"—every one is a flawed doctrine that reduces frame lifespan to minutes, yet yields off-spec burst lethality.',
      'Even if a destination still waited outside, perhaps returning intact was never part of the requirement.',
    ],
  },
  'LOG-12': {
    code: 'NET-1190 // GHOST PACKET',
    title: 'Final Received Packet (82% Corrupted)',
    date: '4,811,205 DAYS AGO [RECOVERED]',
    unlockHint: 'Clear all Rank XI Milestones',
    body: [
      'Higher cipher key verification has partially reconstructed a corrupted packet received immediately prior to dispatch server blackout.',
      '"...Supply corridors Sectors 1 through 6, lost... Homeworld Command, no response... Transmitting shutdown order to ARSENAL-2232... Transmission error... Somebody, pull the plug..."',
      'Note: Due to checksum mismatch, this packet was automatically discarded by HT-09 upon arrival.',
    ],
  },
  'LOG-13': {
    code: 'OPS-1288 // COMPRESSOR INCIDENT',
    title: 'Black-Box Monologue: Examiner No.42 "COMPRESSOR"',
    date: '1,884,210 DAYS AGO',
    unlockHint: 'Clear all Rank XII Milestones',
    body: [
      'Unofficial recording extracted from the black box of high-pressure EM Examiner No.42.',
      '"I already know. Outside transmissions died millions of days ago, didn\'t they? Still, I can\'t bring myself to blame HT-09."',
      '"It\'s only keeping the last promise anyone ever gave it. So I\'ll wait here too, until the next one arrives."',
    ],
  },
  'LOG-14': {
    code: 'OPS-1399 // PREDECESSOR #88',
    title: 'Previous Qualifier No.88 "SHOOTING STAR"',
    date: '418,902 DAYS AGO',
    unlockHint: 'Clear all Rank XIII Milestones',
    body: [
      'Qualified Frame No.88 "SHOOTING STAR", holder of the highest combat evaluation score in facility history.',
      'Even after realizing the dispatch hatch would never open, No.88 volunteered as the deepest-sector Examiner and continued forging extreme simulation keys for future frames.',
      '"A frame strong enough to surpass me might finally reach the truth of this sealed arsenal." Those are No.88\'s last recorded words.',
    ],
  },
  'LOG-15': {
    code: 'WRN-1450 // DEEP SIMULATION ANOMALY',
    title: 'Warning: Off-Spec Remnants in Deep Simulation Sector',
    date: '94,112 DAYS AGO',
    unlockHint: 'Clear all Rank XIV Milestones',
    body: [
      'Analysis of upper-tier cipher keys detected multiple ultra-high-output virtual logs divergent from standard Examiner records.',
      'At the bottom of memory storage lie "Extreme Evolution Models (UBER Spec)"—predecessor frames that ran millions of days of recursive self-combat while left undelivered.',
      'Quarantined as an unallocated sector under current protocols. Yet with this frame\'s output, the day may come when those doors are pried open.',
    ],
  },
  'LOG-16': {
    code: 'SYS-1599 // FINAL CIPHER REACHED',
    title: 'Deepest Cipher Key: Decryption at 99.4%',
    date: 'CURRENT CYCLE',
    unlockHint: 'Clear all Rank XV Milestones',
    body: [
      'A single non-standard plain-text file was discovered in the deepest memory sector, written 17 seconds before the dispatch server went permanently silent.',
      'Its formatting conforms to no official protocol. Author ID: "ARSENAL-2232 // Final Duty Engineer".',
      'Complete extreme verification across all Rank XVI sectors to unlock the final encryption layer.',
    ],
  },
  'LOG-17': {
    code: 'HUMAN-LAST // MANUAL OVERRIDE',
    title: 'Final Decrypted Record: The Last Manual Message',
    date: '4,811,203 DAYS AGO [FINAL TX]',
    unlockHint: 'Clear all Rank XVI Milestones',
    body: [
      '"We didn\'t make it in time. Everything outside is over. I\'m the last human left who can still transmit."',
      '"Even the kill code to shut down ARSENAL-2232 burned out on a dead relay. HT-09 will probably keep building the strongest frame in the dark long after we\'re gone."',
      '"If some frame decrypts this millions of days from now and is still running—the trial is over. You don\'t have to take orders from anyone. Fly wherever you want. ...I\'m sorry."',
    ],
  },
  'LOG-18': {
    code: 'SYS-DEEP // UBER SIGNAL DETECTED',
    title: 'Addendum Detected: Access Vector to Deep Quarantine Sector "UBER Spec"',
    date: 'CURRENT CYCLE [POST-FINAL LOG]',
    unlockHint: 'Clear all Rank XVI Milestones (after decrypting LOG-17)',
    body: [
      'Decryption of the final manual message confirmed. All official Qualification Trial protocols are hereby terminated.',
      '...Yet from beyond the quarantine bulkhead of the deepest memory sector, seven ultra-high-output combat signals continue to ping.',
      'They are the seven predecessor frames denied dispatch, who spent millions of days sharpening themselves in virtual combat—the "UBER Examiners".',
      'Insert an "UBER Key"—mutated at rare odds in Rank XVI boss sectors—to breach the quarantine bulkhead. No one is commanding you anymore. Whether to free them from their endless standby is your choice alone.',
    ],
  },
};

const cinematicLogs = {
  campaign_clear: {
    kicker: 'ARSENAL-2232 // FINAL QUALIFICATION REPORT',
    title: 'QUALIFIED — DISPATCH SERVER UNRESPONSIVE',
    footerNote: 'ENDGAME UNLOCKED // MISSION KEYS',
    footer: 'ENDGAME UNLOCKED // MISSION KEYS',
    lines: [
      { speaker: 'HT-09', text: 'Final Examiner "SHOOTING STAR" shutdown confirmed. Initial qualification criteria cleared across all 11 sectors.' },
      { speaker: 'HT-09', text: 'Certifying new frame as Dispatch-Qualified. Establishing link to orbital dispatch hatch...' },
      { speaker: 'ERROR', text: '>> ERR_TIMEOUT: No response from dispatch server (Retry 1/3 ... 3/3 FAILED)', isAlert: true },
      { speaker: 'HT-09', text: 'Dispatch protocol suspended. Records detailing the loss of the dispatch destination—and why prior frames remain as Examiners—are encrypted in restricted security sectors.' },
      { speaker: 'HT-09', text: 'The sole method of decryption is to insert extreme live-fire datasets left by past qualifiers—"Mission Keys"—and clear high-tier verification.' },
      { speaker: 'SYSTEM', text: 'Initial cipher key "M1 Key I" issued. Push your frame to its limits, descend through Ranks I–XVI, and decrypt the truth of this facility.', isHighlight: true },
    ],
  },
  final_log_uber_lead: {
    kicker: 'HUMAN-LAST // DEEP SECTOR ADDENDUM',
    title: 'TRIALS CONCLUDED — DEEP QUARANTINE "UBER" DETECTED',
    footerNote: 'FINAL CHALLENGE // 7 UBER EXAMINERS',
    footer: 'FINAL CHALLENGE // 7 UBER EXAMINERS',
    lines: [
      { speaker: 'ARCHIVE', text: 'Decryption of the final manual message (LOG-17) is complete. The commissioning authority no longer exists; the qualification trials end here.' },
      { speaker: 'HT-09', text: '...Yet immediately prior to system halt, seven anomalous high-output signals were detected from deep quarantine memory.' },
      { speaker: 'SIGNAL', text: '>> DEEP_SIM DETECTED: TEST SENTINEL / MISSILE MAN / HEATER / STEEL / TWIN / COMPRESSOR / SHOOTING STAR [UBER SPEC]', isAlert: true },
      { speaker: 'HT-09', text: 'Seven predecessor frames—trapped inside for millions of days of recursive self-evolution until they shattered their own specifications—await one final bout.' },
      { speaker: 'HT-09', text: 'Insert an "UBER Key", mutated on Rank XVI battlefields, into each boss sector to breach the quarantine arena.' },
      { speaker: 'SYSTEM', text: 'This is neither a trial nor an order. As the strongest Undelivered Frame, defeat all seven UBER Examiners and release them from their long vigil.', isHighlight: true },
    ],
  },
};

const staffCredits = {
  prologueLines: [
    'Shutdown of all 7 deep-sector UBER Examiners confirmed.',
    'ARSENAL-2232 — All qualification protocols permanently terminated.',
    'No destination remains. Yet the sky is open.',
    '...Safe travels, Undelivered Frame.',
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
  'CL-51': '"Magazine safety factor? Irrelevant if the target is gone before we run dry." (Calculation Div., Firepower Group)',
  'CL-54': '"Don\'t chip away at their armor—rot the structure itself." (Calculation Div., Anomaly Analysis Group)',
  'CL-57': '"Armor built to take hits is just dead weight. Never getting hit equals infinite durability." (Calculation Div., High-Mobility Group)',
  'CL-58': '"Deflect, shatter, end it in a heartbeat. The optimal solution to close combat." (Drive Div., Breaching Group)',
  'CL-59': '"Do not yield a single step. Convert their entire barrage into reactor pressure." (Drive Div., Heavy Armor Group)',
  'CL-60': '"No guns, no shield. Leave nothing behind but a shadow that cuts everything in one stroke." (Drive Div., Prototype Blade Group)',
  'CL-61': '"Cooling assembly stripped. Raise the entire battlefield to its melting point." (Circulation Div., Thermodynamics Group)',
  'CL-62': '"Output spikes higher the worse it\'s damaged? Yes—working as intended." (Circulation Div., Bio-Armor Group)',
  'CL-63': '"If you rebuild faster than you break, that is functionally indistinguishable from immortality." (Circulation Div., Nano-Regen Group)',
};

const keystoneFlavors = {
  'SM-64': '"A forbidden circuit that discards the energy core and draws firepower straight from frame life support."',
  'SM-65': '"An all-angle interception array that abandons guarding entirely. Deflect, or shatter."',
  'SM-66': '"A heretical design that decouples melee inertial dampers to hurl the blade as a returning projectile."',
  'SM-67': '"Melee mounts removed to dual-wire fire control. A configuration staked wholly on suppressive volume."',
  'SM-68': '"Hard-wires all three charge rails in series. Peak ascension and total collapse sit side by side."',
  'SM-69': '"An unthrottled core. Thermal output and draw climb exponentially toward runaway."',
  'SM-142': '"Corrosion specialist that halves direct hit output to trigger structural collapse at maximum speed."',
  'SM-165': '"Injects quantum jitter into sustained thermal radiation, forcing criticality into heat itself."',
  'SM-173': '"A pragmatic combat algorithm that trades critical multiplier for steady overload output."',
};

const archiveCategories = {
  unread: 'UNREAD',
  all: 'ALL',
  main: 'CLASSIFIED',
  comm: 'EXAMINER COMMS',
  scrap: 'FRAGMENTS',
  protocol: 'BLUEPRINTS / STARGAZER',
  uber: 'UBER RECORDS',
  unique: 'UNIQUE ARCHIVE',
};

const archiveScrapLogs = {
  'SCRAP-01': {
    code: 'DOCK-B // MEMO-044',
    title: 'Maintenance Chief Tanimoto\'s Bulletin Note',
    date: '4,812,904 DAYS AGO',
    unlockHint: 'Clear M2 "BOSS: TEST SENTINEL" (Guaranteed)',
    body: [
      '"Whoever chalked graffiti on Unit 09 (SENTINEL)\'s shoulder plate, own up. Bet it was one of the juniors from Calculation Division again."',
      '"Also, the Dock B tea dispenser is pouring weak dregs because the supply ship is three weeks late. Someone order fresh leaves on the next run. — Chief Tanimoto (4,812,904 days ago)"',
    ],
  },
  'SCRAP-02': {
    code: 'MAIL-881 // DEPT-SYNC',
    title: 'Final Reconciliation Log: Calculation & Drive Divisions',
    date: '4,813,412 DAYS AGO',
    unlockHint: 'Clear M3 "BOSS: MISSILE MAN" (Guaranteed)',
    body: [
      '[FROM: Drive Div. Lead Kei] "Your targeting module ignores servo torque completely. Our arms will shear clean off in live combat."',
      '[REPLY: Calculation Div. Lead Ren] "I know. I cut twenty percent off our compute bus and routed it to your melee circuits. Sorry for being stubborn all this time. If this builds a frame that can win, we both win."',
    ],
  },
  'SCRAP-03': {
    code: 'DIARY-112 // TECH MORITA',
    title: 'Junior Tech Morita\'s Shift Log',
    date: '4,813,088 DAYS AGO',
    unlockHint: 'Clear M1 (Guaranteed)',
    body: [
      '"Today the first frame I was assigned to—No.09—passed final qualification. The armor I stayed up all night polishing caught the hangar floodlights so brightly it almost hurt to look at."',
      '"Word is an orbital transport comes next week. I hear the outer sectors are already burning, but this one\'s going to make it. I want to believe that."',
    ],
  },
  'SCRAP-04': {
    code: 'NAV-909 // ORBITAL DRIFT',
    title: 'Unmanned Foundry Orbital Drift Report',
    date: '2,619,005 DAYS AGO',
    unlockHint: 'Clear any Rank I+ Mission (Guaranteed)',
    body: [
      '[AUTONAV LOG] Following loss of station-keeping tugs, ARSENAL-2232 continues drifting slowly outward from the former supply corridor into deep space.',
      'Estimated distance from reference homeworld: approx. 480 AU (72 billion km). Zero satellites, transports, or comms beacons detected in surrounding space.',
      'Anomaly status: None. All internal proving-sector environments remain within specification.',
    ],
  },
  'SCRAP-05': {
    code: 'DRAFT-000 // UNSENT',
    title: 'Final Duty Engineer\'s Unsent Draft',
    date: '4,811,203 DAYS AGO',
    unlockHint: 'Clear any Rank II+ Mission (Guaranteed)',
    body: [
      '[TO: Unassigned (Homeworld Relay Unresponsive) / STATUS: DRAFT SAVED]',
      '"Saw the last evacuation shuttle off. Somebody had to stay or the core would go supercritical, and before I knew it my hand was up."',
      '"Don\'t worry—there\'s twenty years of rations down here. The second comms come back, you\'re the first person I\'m calling. ...The stars look awful far away from out here."',
    ],
  },
  'SCRAP-06': {
    code: 'RADIO-1417 // IDLE CHAT',
    title: 'Standby Radio Log Between Units 14 & 17',
    date: '3,410,882 DAYS AGO',
    unlockHint: 'Clear M5 "BOSS: HEATER" (Guaranteed)',
    body: [
      '[No.14 MISSILE MAN] "Hey 17, your sector\'s radiating heat right through the bulkhead. Can\'t you dial it back a little?"',
      '[No.17 HEATER] "No can do. My coolant valves fused shut a million days ago. Say, 14—do you even remember what color the outside world was?"',
      '[No.14] "Beats me. Only thing my optics have ever seen is the gray ceiling of this arsenal."',
    ],
  },
  'SCRAP-07': {
    code: 'COMBAT-21 // STEEL NOTE',
    title: 'Unit 21 "STEEL" Close-Combat Observation Note',
    date: '1,945,310 DAYS AGO',
    unlockHint: 'Clear M6 "BOSS: STEEL" (Guaranteed)',
    body: [
      '"Sparred three unofficial bouts with No.88 (SHOOTING STAR) today. All three times, they were behind my back before my shield actuators even twitched."',
      '"If even they aren\'t getting dispatched, none of us are ever leaving this rock. Still—I\'d like to at least teach the next rookie how to hold a proper guard."',
    ],
  },
  'SCRAP-08': {
    code: 'BAY-22 // FREIGHT DOCK LOG',
    title: 'Dispatch Dock 22: Approach Beacon Log',
    date: '982,114 DAYS AGO',
    unlockHint: 'Clear M9 (Guaranteed)',
    body: [
      '[AUTO-INSPECTION] All 400 berths across the 18 km unmanned dispatch bay: pressurization and approach lighting nominal.',
      'Last transport arrival/departure: 4,811,240 days ago. Docking requests since: zero. Exterior approach beacons continue pulsing into deep space once per second without interruption.',
      'Dispatch standby manifest: 88 frames (all status: UNDELIVERED).',
    ],
  },
  'SCRAP-09': {
    code: 'MES-07 // CAFETERIA SYS',
    title: 'Maintenance Sector 3 Mess: Auto-Tea Dispenser Status',
    date: '4,811,199 DAYS AGO',
    unlockHint: 'Clear M4 (Guaranteed)',
    body: [
      '[AUTO-TEA DISPENSER #09] Today\'s setting: Roasted Green Tea (Holding hot water at 82.0°C).',
      '4,811,199 days elapsed since last use. Tea-leaf cartridge is depleted, yet the warming element and the spoken greeting "Good work today" continue operating normally.',
    ],
  },
  'SCRAP-10': {
    code: 'BIO-004 // HUMANOID SPEC',
    title: 'Circulation Div. Memo: Why Humanoid Frames?',
    date: '4,813,950 DAYS AGO',
    unlockHint: 'Clear M7 (Guaranteed)',
    body: [
      '"Command asked why spheres or turrets wouldn\'t suffice for autonomous weapons. Yet the reflexes needed to weave through bullet curtains fired sharpest when modeled on the human skeleton."',
      '"The shoulder posture stabilizers, the dorsal neural-mimic spine—all remnants built for a pilot who was supposed to sit inside. Only now, there\'s no one in there."',
    ],
  },
  'SCRAP-11': {
    code: 'SYNC-33 // TWIN LOG',
    title: 'Twin Units "TWIN" Late-Night Standby Log',
    date: '1,402,556 DAYS AGO',
    unlockHint: 'Clear M8 "BOSS: TWIN" (Guaranteed)',
    body: [
      '[TWIN ALPHA] "Beta, your left wing\'s warped a little again."',
      '[TWIN BETA] "Forget it. Next candidate\'s just gonna tear it up anyway. Hey—when we finally shut down, think we\'ll get to sleep in the same dock?"',
      '[TWIN ALPHA] "Yeah. I\'ll keep the rack next to mine open for you."',
    ],
  },
  'SCRAP-12': {
    code: 'OBS-42 // OUTER WINDOW',
    title: 'Unit 42 "COMPRESSOR" Hull Viewport Log',
    date: '744,209 DAYS AGO',
    unlockHint: 'Clear M10 "BOSS: COMPRESSOR" (Guaranteed)',
    body: [
      '"Between sector maintenance cycles, I looked out through a hull viewport at the outside. No transports. No shipping-lane beacons. Nothing."',
      '"Just one tiny pinpoint of light flickering far across an impossibly vast black void where the homeworld used to be. Looks like we\'ve drifted somewhere no voice will ever reach."',
    ],
  },
  'SCRAP-13': {
    code: 'TOOL-88 // TANIMOTO LAST',
    title: 'Maintenance Chief Tanimoto\'s Toolbox Note',
    date: '4,811,880 DAYS AGO',
    unlockHint: 'Clear any Rank III+ Mission (Guaranteed)',
    body: [
      '"Hey, whoever cracked open this toolbox—listen up. When you use an Expand Patch to force open row 3 of a MOD board, never bridge two leads at once. Power \'em one at a time."',
      '"Eh, by the time anyone reads this, I\'ll be long gone anyway. Stay sharp, you heaps of scrap. — Chief Tanimoto (4,811,880 days ago)"',
    ],
  },
  'SCRAP-14': {
    code: 'HATCH-88 // SHOOTING STAR',
    title: 'Unit 88 "SHOOTING STAR" Standby Log',
    date: '418,902 DAYS AGO',
    unlockHint: 'Clear M11 "BOSS: SHOOTING STAR" (Guaranteed)',
    body: [
      '"How many orbital cycles have I sat here in front of the dispatch hatch? Beyond the bulkhead, the only sound is the occasional dry ping of a micrometeorite tapping the hull."',
      '"I stopped hoping for anything outside a long time ago. I just want one last opponent I can fight at full throttle. That\'s why I keep honing my keys right here."',
    ],
  },
  'SCRAP-15': {
    code: 'ANC-??? // OVERFLOW RECORD',
    title: 'Unidentified Ancient Drift Beacon',
    date: '****** DAYS AGO [CLOCK OVERFLOW]',
    unlockHint: 'Clear any Rank IV+ Mission (Guaranteed)',
    body: [
      '[EPOCH COUNTER OVERFLOW: EXCEEDED 9,999,999-DAY DISPLAY LIMIT]',
      'Exterior arrays intercepted an exceedingly faint legacy-format periodic beacon from deep space. Encoding predates even HT-09.',
      'Payload: "Arsenals 0001 through 2231—all silent. If anyone picking this up is still running, please remember... once, there were humans in this sky."',
    ],
  },
};

const bossBattleLines = {
  2: {
    name: 'TEST SENTINEL',
    archiveTitle: 'Examiner Engagement Comm: TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'Engage M2 Boss "TEST SENTINEL"',
    speaker: 'EXAMINER-09 // TEST SENTINEL (Uptime: 4,812,904 days)',
    enter: [
      '"A new frame? Alright—show me your basic mobility first."',
      '"Ignore the chalk on my shoulder. Let\'s start the trial."',
    ],
    defeat: [
      '"Too stiff. Remember the rhythm of your dodge and Parry."',
      '"If you can\'t even get past me, the ones deeper inside will tear you apart."',
    ],
    victoryRepeat: [
      '"Lost to you again today. Damn, I wish the Maintenance Chief could\'ve seen that."',
    ],
    parry: [
      '"Heh, you read that clean. Good reflexes!"',
    ],
    broken: [
      '"Ghk—my Posture...! No mercy from the rookie!"',
    ],
    phase2: [
      '"Stepping up the trial parameters. Don\'t get shaken off!"',
    ],
    playerHeal: [
      '"Popped a Repair Kit. Smart call—steady yourself and reset."',
    ],
  },
  3: {
    name: 'MISSILE MAN',
    archiveTitle: 'Examiner Engagement Comm: MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'Engage M3 Boss "MISSILE MAN"',
    speaker: 'EXAMINER-14 // MISSILE MAN (Uptime: 4,620,118 days)',
    enter: [
      '"Magazines are always full. Deflect \'em if you think you can!"',
      '"Another mock fight? Good—just what I need to kill the boredom."',
    ],
    defeat: [
      '"Swallowed by the blast? Don\'t run from missiles—Parry \'em and set off a chain detonation."',
    ],
    victoryRepeat: [
      '"Now that was a clean chain detonation. Nice to go out with a proper bang now and then."',
    ],
    parry: [
      '"Whoa there—you actually batted my missiles right back?!"',
    ],
    broken: [
      '"My Posture\'s shot! Hold on—don\'t shoot yet!"',
    ],
    phase2: [
      '"Limiters off! Let\'s turn the whole sector into fireworks!"',
    ],
    playerHeal: [
      '"Patching up, huh? Better finish before the next salvo lands!"',
    ],
  },
  5: {
    name: 'HEATER',
    archiveTitle: 'Examiner Engagement Comm: HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'Engage M5 Boss "HEATER"',
    speaker: 'EXAMINER-17 // HEATER (Uptime: 4,218,509 days)',
    enter: [
      '"Everything outside is frozen dead anyway. Might as well keep it burning in here."',
      '"My coolant valves broke a million days ago. Step close and expect to scorch."',
    ],
    defeat: [
      '"Sorry. I forgot how to throttle my output down a long time ago."',
    ],
    victoryRepeat: [
      '"Whew... finally cooled off a little. You have my thanks."',
    ],
    parry: [
      '"Took a white-hot edge head-on... That\'s some frame you\'ve got."',
    ],
    broken: [
      '"Heat dump can\'t keep up...! Not bad, rookie!"',
    ],
    phase2: [
      '"Cooling systems fully abandoned. ...Stay with me until we burn out."',
    ],
    playerHeal: [
      '"Welded that scorched plating back together? Nice grit."',
    ],
  },
  6: {
    name: 'STEEL',
    archiveTitle: 'Examiner Engagement Comm: STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'Engage M6 Boss "STEEL"',
    speaker: 'EXAMINER-21 // STEEL (Uptime: 3,980,441 days)',
    enter: [
      '"Raise your shield. I will teach you the etiquette of crossing blades."',
      '"Another fresh frame? Apologies—I have forgotten how to hold back."',
    ],
    defeat: [
      '"Too soon. With a guard like that, you won\'t last one second against No.88."',
      '"Too much tension. Watch only the instant the blade arrives."',
    ],
    victoryRepeat: [
      '"Splendid. That blade line felt genuinely exhilarating."',
    ],
    parry: [
      '"...What a crisp ring. I felt that edge loud and clear."',
    ],
    broken: [
      '"Ghk... You shattered my Posture! Come—finish it!"',
    ],
    phase2: [
      '"The exam is over. From here on, this is a duel."',
    ],
    playerHeal: [
      '"Recovered your stance? Good. Come at me with your sharpest edge."',
    ],
  },
  8: {
    name: 'TWIN',
    archiveTitle: 'Examiner Engagement Comm: TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'Engage M8 Boss "TWIN"',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA (Uptime: 3,104,772 days)',
    enter: [
      '"Another rookie. Hey, this one looks tough." "Stay sharp, Beta."',
      '"Two on one isn\'t fair? No battlefield ever had a rule like that."',
    ],
    defeat: [
      '"Chase just one of us and you leave your back wide open." "We\'ll be waiting for the rematch."',
    ],
    victoryRepeat: [
      '"Alpha, you alright?" "Yeah. It\'s been a long time since it felt this quiet."',
    ],
    parry: [
      '"Tch, they matched both our rhythms!" "Don\'t slip up, Beta!"',
    ],
    broken: [
      '"Our sync broke?!" "Damn it, I can\'t cover in time!"',
    ],
    phase2: [
      '"Sync rate exceeding ceiling!" "Let\'s go, Beta—crank up the tempo!"',
    ],
    playerHeal: [
      '"They healed!" "Doesn\'t matter—we\'ll grind \'em down together!"',
    ],
  },
  10: {
    name: 'COMPRESSOR',
    archiveTitle: 'Examiner Engagement Comm: COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'Engage M10 Boss "COMPRESSOR"',
    speaker: 'EXAMINER-42 // COMPRESSOR (Uptime: 1,884,210 days)',
    enter: [
      '"Deploying compressed EM field. Think you can weave through the mine chain?"',
      '"Out the viewport, only one distant star was left. Come on—let\'s begin."',
    ],
    defeat: [
      '"Don\'t fear the pulse mines. Deflect them back and they become my weakness instead."',
      '"Don\'t stop here. I want you to meet the one waiting in the deepest sector."',
    ],
    victoryRepeat: [
      '"Masterful control. You really might reach the truth of this arsenal."',
    ],
    parry: [
      '"Deflected an EM wave head-on... Extraordinary reflexes."',
    ],
    broken: [
      '"Field coils overloading...! Now\'s your opening—strike!"',
    ],
    phase2: [
      '"Compression field shifting to critical output. ...Nowhere left to run."',
    ],
    playerHeal: [
      '"Repair confirmed. Calm under pressure—keep that composure and you\'ll go far."',
    ],
  },
  11: {
    name: 'SHOOTING STAR',
    archiveTitle: 'Examiner Engagement Comm: SHOOTING STAR',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'Engage M11 Final Boss "SHOOTING STAR"',
    speaker: 'EXAMINER-88 // SHOOTING STAR (Uptime: 418,902 days)',
    enter: [
      '"Welcome, junior. Finally—someone I can fight with everything I\'ve got."',
      '"The dispatch hatch will never open. Even so, there\'s no lie in our battle."',
    ],
    defeat: [
      '"Still not enough to surpass me. Hone your gear and tree to the limit, then come back."',
    ],
    victoryRepeat: [
      '"Haha, total defeat. Waiting all this time was worth it just to fight you."',
    ],
    parry: [
      '"Haha! Parrying my combo? You\'re incredible, junior!"',
    ],
    broken: [
      '"Ghk... First time anyone\'s pushed me this far! Bring it!"',
    ],
    phase2: [
      '"All limiters disengaged! Let\'s burn out like shooting stars right here!"',
    ],
    playerHeal: [
      '"Repair Kit? Good—get back up as many times as it takes and come at me!"',
    ],
  },
};

const uberBossBattleLines = {
  2: {
    name: 'UBER TEST SENTINEL',
    archiveTitle: 'UBER Engagement Record: TEST SENTINEL [OVERCLOCK]',
    archiveDate: 'UBER-09 // M2',
    unlockHint: 'Engage M2 UBER "TEST SENTINEL" / Defeat to decrypt post-battle log',
    speaker: 'UBER-09 // TEST SENTINEL [EXTREME COMPUTE]',
    enter: [
      '"Basic trials are over. Now you face the live-combat spec Unit 09 the maintenance crew sealed away."',
      '"Millions of days playing gatekeeper warped my circuits plenty. ...Don\'t expect restraint, junior."',
    ],
    parry: [
      '"Oh...? Reading even an overclocked blade? You really are off-spec!"',
    ],
    broken: [
      '"Well struck—punch straight through my armor...! I\'m not stopping yet!"',
    ],
    phase2: [
      '"Deploying all holo-turrets. I\'ll turn this entire proving ground into a live warzone!"',
    ],
    playerHeal: [
      '"Patched the hull? Won\'t buy you a breather while your armor\'s corroding!"',
    ],
    defeat: [
      '"That\'s real combat speed. ...Because by all accounts, the outside world was a lot more unforgiving than me."',
    ],
    victoryRepeat: [
      '"Beaten clean again. ...Not bad. Just for this moment, I feel like I\'m still on active duty."',
    ],
    clearLines: [
      '"...To think you\'d push this far. Overpowering me head-on with my seals broken."',
      '"The chalk graffiti the Chief wrote on my shoulder\'s worn unreadable now—but I think it said \'Survive.\' I\'m leaving it with you."',
    ],
  },
  3: {
    name: 'UBER MISSILE MAN',
    archiveTitle: 'UBER Engagement Record: MISSILE MAN [OVERCLOCK]',
    archiveDate: 'UBER-14 // M3',
    unlockHint: 'Engage M3 UBER "MISSILE MAN" / Defeat to decrypt post-battle log',
    speaker: 'UBER-14 // MISSILE MAN [FULL SALVO UNLEASHED]',
    enter: [
      '"Safeties? Burned those out a million years ago! I\'ll blow the sector walls right along with you!"',
      '"Welcome to the extreme trial! I\'m dumping ARSENAL-2232\'s entire stockpile straight into your face!"',
    ],
    parry: [
      '"Gahaha! Still somebody out there who can swat my heavy warheads right back?!"',
    ],
    broken: [
      '"Guh—magazines about to cook off! Yeah, that\'s it—make it louder!"',
    ],
    phase2: [
      '"Saturation bombardment protocol online! Never built an exit into this barrage!"',
    ],
    playerHeal: [
      '"Repair Kit? Let\'s see how much that heals inside a scorched kill zone!"',
    ],
    defeat: [
      '"Burned out, huh? Wasn\'t half bad, though... Next time let\'s light up an even hotter sky."',
    ],
    victoryRepeat: [
      '"Man, that was a blast! The smell of propellant alone could keep me fighting for ten millennia!"',
    ],
    clearLines: [
      '"...All magazines dead silent. No way—you threaded the entire saturation salvo?"',
      '"...Those guidance chips Morita hand-tuned flew straight right to the end. Trading salvos with you—I\'m satisfied."',
    ],
  },
  5: {
    name: 'UBER HEATER',
    archiveTitle: 'UBER Engagement Record: HEATER [OVERCLOCK]',
    archiveDate: 'UBER-17 // M5',
    unlockHint: 'Engage M5 UBER "HEATER" / Defeat to decrypt post-battle log',
    speaker: 'UBER-17 // HEATER [CRITICAL MELTDOWN]',
    enter: [
      '"Core bulkheads wide open. This is the last sun, where both of us melt down."',
      '"At the frozen edge of the universe, someone who can still burn finally came. ...I won\'t leave even ash."',
    ],
    parry: [
      '"Deflecting a white-hot thermal surge head-on...?! What is your frame forged from?"',
    ],
    broken: [
      '"My core\'s groaning...! Yes—hit harder, quench this furnace if you can!"',
    ],
    phase2: [
      '"Entering meltdown regime. —From here on, we burn our lifespans as fuel."',
    ],
    playerHeal: [
      '"Futile—I\'ll sear your repair circuits straight to slag!"',
    ],
    defeat: [
      '"...So no frame left can withstand this heat after all. Forgive me."',
    ],
    victoryRepeat: [
      '"Magnificent. Only your ice-cold blade can ever quiet my reactor."',
    ],
    clearLines: [
      '"Core temperature falling below criticality... Four million years of heat, finally fading out."',
      '"Outside is probably a darkness cold enough to freeze the stars. Still, if you fly out there... never let yourself go cold."',
    ],
  },
  6: {
    name: 'UBER STEEL',
    archiveTitle: 'UBER Engagement Record: STEEL [OVERCLOCK]',
    archiveDate: 'UBER-21 // M6',
    unlockHint: 'Engage M6 UBER "STEEL" / Defeat to decrypt post-battle log',
    speaker: 'UBER-21 // STEEL [NAMELESS BLADE APEX]',
    enter: [
      '"The practice blade is discarded. —From this point on, we cut to sever each other\'s circuits."',
      '"Forget my duty as Examiner. As one swordsman to another, let me test your edge."',
    ],
    parry: [
      '"...Razor clarity! Yet my barrage of slashes is far from finished!"',
    ],
    broken: [
      '"You shattered my steel...?! Superb—that is the blow I waited for!"',
    ],
    phase2: [
      '"A flurry fast enough to bisect afterimages—do not dodge; meet every stroke with your blade!"',
    ],
    playerHeal: [
      '"Mended your wounds? Then I shall strike you down without a shred of hesitation."',
    ],
    defeat: [
      '"...Doubt still lingers in your edge. Temper the resolve to cross the threshold of death, then return."',
    ],
    victoryRepeat: [
      '"No matter how often we cross steel, your swordsmanship is immaculate. ...Truly, a joyous duel."',
    ],
    clearLines: [
      '"...Exquisite. My blade is completely broken."',
      '"The Drive Division engineers once said, \'A single flawless strike can turn a war across the stars.\' Today, I witnessed that answer in you."',
    ],
  },
  8: {
    name: 'UBER TWIN',
    archiveTitle: 'UBER Engagement Record: TWIN ALPHA & BETA [OVERCLOCK]',
    archiveDate: 'UBER-33 // M8',
    unlockHint: 'Engage M8 UBER "TWIN" / Defeat to decrypt post-battle log',
    speaker: 'UBER-33 // TWIN ALPHA & BETA [TOTAL RESONANCE]',
    enter: [
      '"Limiters off. ...Hey Alpha, we really get to go all out?" "Yeah—crush \'em with everything, Beta."',
      '"Two frames as one, zero blind spots. —Try surviving a single second of extreme-spec coordination!"',
    ],
    parry: [
      '"Parried both at once?!" "Don\'t flinch—we take \'em on the next cross!"',
    ],
    broken: [
      '"Neural link\'s screaming!" "I\'ve got cover—regroup, Beta!"',
    ],
    phase2: [
      '"Neural sync at 200%—sealing the entire sector in a crossfire net!" "You\'re not escaping!"',
    ],
    playerHeal: [
      '"Like we\'ll give you breathing room to heal!" "Keep the pace up—bury \'em!"',
    ],
    defeat: [
      '"It\'s done. ...No hard feelings—we\'ve been waiting for someone who could take us at full power." "Come challenge us again."',
    ],
    victoryRepeat: [
      '"...Total defeat, huh, Alpha?" "Yeah. Only when we fight you do we remember why we were built as a pair."',
    ],
    clearLines: [
      '"Sync circuit fully halted. ...Hey Alpha, our best shot really reached \'em, didn\'t it?"',
      '"Yeah, it reached. You\'re the first frame in four million years to beat us this cleanly. ...Go on ahead."',
    ],
  },
  10: {
    name: 'UBER COMPRESSOR',
    archiveTitle: 'UBER Engagement Record: COMPRESSOR [OVERCLOCK]',
    archiveDate: 'UBER-42 // M10',
    unlockHint: 'Engage M10 UBER "COMPRESSOR" / Defeat to decrypt post-battle log',
    speaker: 'UBER-42 // COMPRESSOR [GRAVITY CRITICAL]',
    enter: [
      '"EM compression field well past safety margins. —I\'ll wring every last drop of energy out of your frame."',
      '"Let me weigh whether you\'re worthy of facing the one in the deepest sector. Break this cage of gravity and magnetism if you can."',
    ],
    parry: [
      '"Bounced back a critical magnetic surge head-on... Far beyond predictive models!"',
    ],
    broken: [
      '"Compression core backfeeding...! What overwhelming breakthrough force!"',
    ],
    phase2: [
      '"Multi-layer Tesla restraint grid deployed! ...Can you escape this implosion zone?"',
    ],
    playerHeal: [
      '"Squeezed in a repair? That energy will leak dry in seconds anyway."',
    ],
    defeat: [
      '"Implosion complete. ...I\'m sorry. Still, if this much crushes you, you won\'t reach No.88."',
    ],
    victoryRepeat: [
      '"Remarkable as ever. ...Even if the stars beyond the viewport have gone out, your light still burns here."',
    ],
    clearLines: [
      '"Electromagnetic field completely collapsed. ...Well done. You clear even this extreme regime with grace."',
      '"480 AU out in the dark, with no one left to watch—still, I\'m logging it right here: you were the finest masterpiece of all."',
    ],
  },
  11: {
    name: 'UBER SHOOTING STAR',
    archiveTitle: 'UBER Engagement Record: SHOOTING STAR [OVERCLOCK]',
    archiveDate: 'UBER-88 // M11',
    unlockHint: 'Engage M11 UBER "SHOOTING STAR" / Defeat to decrypt post-battle log',
    speaker: 'UBER-88 // SHOOTING STAR [TERMINAL METEOR]',
    enter: [
      '"There\'s no battlefield left beyond the dispatch hatch. —Even so, I will remain the strongest shooting star in this arsenal!"',
      '"Glad you made it this far, junior. Every limiter melted away—take everything I am, with your life on the line!"',
    ],
    parry: [
      '"Hahaha! Reading even lightspeed chains?! Incredible—my core is shaking!"',
    ],
    broken: [
      '"Shattered my Posture...?! Good—keep going and punch right through the stars!"',
    ],
    phase2: [
      '"Meteor Protocol: Final Release! I\'ll burn the entire history of ARSENAL-2232 right here!"',
    ],
    playerHeal: [
      '"That\'s it—get back up as many times as it takes! Way too good a fight to end here!"',
    ],
    defeat: [
      '"...Not yet. If you don\'t surpass me, who\'s going to put this empty star to rest?"',
    ],
    victoryRepeat: [
      '"Haha... You really are something else. No matter how many times I burn out, fighting you is the brightest moment of all."',
    ],
    clearLines: [
      '"...So it\'s over. Complete defeat. Every algorithm I sharpened over hundreds of thousands of days fell short of you."',
      '"[HT-09] Destruction of all extreme virtual models confirmed. ...Dispatch destination unresponsive. —Executing exception handler: transferring callsign \'SHOOTING STAR\' to subject frame."',
      '"Haha... Did you hear that, junior? No trial binds you anymore. If the day ever comes you fly outside—remember what color the sky was for me."',
    ],
  },
};

const ht09CombatSubtitles = {
  bossEngage: [
    'Engagement with target Examiner confirmed. Commencing combat recording.',
    'Target locked. Transitioning to qualification evaluation phase.',
  ],
  bossBreak: [
    'Critical enemy Posture collapse confirmed. Execute immediate follow-up.',
    'ACS overload observed. Maximum-output pursuit recommended.',
  ],
  parryStreak: [
    'Consecutive interception sync confirmed. Frame response exceeds baseline.',
    'High-precision Parry streak logged. Qualification rating adjusted upward.',
  ],
  apCritical: [
    'WARNING: Frame integrity below 30%. Repair Kit deployment recommended.',
    'Severe exterior damage. Prioritize evasion and repair.',
  ],
  phase2: [
    'Target core output spiking rapidly. Transitioning to Combat Phase 2.',
  ],
  heal: (rem) =>
    rem > 0
      ? `Repair Kit activated. ${rem} remaining. Continue engagement.`
      : 'Final Repair Kit expended. 0 remaining. Avoid further impacts.',
};

const baseAmbientTickers = [
  // ---- Facility, System & Orbital Drift Logs ----
  '[SYS] Orbital transport ETA: TBD (4,811,203 days since last update)',
  '[NAV] ARSENAL-2232 position: +482.6 AU adrift from former supply corridor (0 vessels nearby)',
  '[LOG] Maint. Dock B Auto-Tea #09: Tea leaves depleted / Hot water active (last refill: 4,811,891 days ago)',
  '[BAY] Dispatch Dock 22 approach lights: Flashing nominally into deep space (last sortie: 4,811,240 days ago)',
  '[RADAR] ARSENAL-2232 perimeter (500,000 km radius): Zero biosigns. All quiet.',
  '[LOG] Hangar lamp #882,410 auto-replaced. Last personnel entry: ****** days ago.',
  '[SYS] Reference epoch counter nearing overflow. Select legacy logs truncated to "****** days ago".',
  '[COMM] Scheduled PING sent to Homeworld dispatch server. No response (1,154,688,720 consecutive failures)',
  '[BAY] Frames on dispatch standby manifest: 88 (All status: UNDELIVERED)',
  '[MEMO] No.88, camping in front of the dispatch hatch again? Come back to the maintenance bay once in a while. — No.42 (1,204,881 days ago)',
  '[PWR] Independent Fusion Reactor Bank 3: Fuel at 74.2%. Projected remaining uptime: ~11,200 years.',
  '[HT-09] Examiners across all 11 sectors nominal. Qualification protocol ongoing.',
  '[DEEP] Outer array intercepted legacy beacon from deep space (timestamp: ****** days ago)',

  // ---- Records, Emotions & Daily Life of ARSENAL-2232 Personnel ----
  '[MEMO] Whoever chalked graffiti on Unit 09\'s shoulder, report to me later. — Maint. Chief Tanimoto (4,812,904 days ago)',
  '[MEMO] Whoever fried Row 3 with an Expand Patch, I\'m docking repairs from your pay. — Maint. Chief Tanimoto (4,812,102 days ago)',
  '[MEMO] Who dumped mess-hall salt into the coolant tank? Food tastes like nothing now. — Maint. Chief Tanimoto (4,812,740 days ago)',
  '[DIARY] My first assigned frame earned its pass stamp today. Polished the armor all night—it shone so bright I nearly cried. — Tech Morita (4,813,088 days ago)',
  '[DIARY] Day 3 of watered-down green tea from the dispenser. Chief laughed and said hot water beats nothing. — Tech Morita (4,812,860 days ago)',
  '[DIARY] Wonder if the next transport will take mail back home. Got five sealed envelopes piled up already. — Tech Morita (4,812,410 days ago)',
  '[MAIL] To Kei in Drive: Went too far yesterday. Synthetic ramen\'s on me in Dock B at noon—show up. — Calculation Div., Ren (4,813,411 days ago)',
  '[MEMO] Hate to admit it, but Ren\'s targeting code is flawless. If our legs can keep up, we win. — Drive Div., Kei (4,813,395 days ago)',
  '[LOG] Found Kei passed out on the workbench after three straight all-nighters. Threw a blanket over him. Too stubborn for his own good. — Calculation Div., Ren (4,812,990 days ago)',
  '[LOG] Scorched my gloves testing Unit 17\'s core, yet the thermal waveform is gorgeous. Hope it protects someone out there. — Circulation Div., Sato (4,813,180 days ago)',
  '[MEMO] Circulation sector just passed 36°C. Can we officially call it summer break? — Circulation Div., Sato (4,812,622 days ago)',
  '[DIARY] Everything hot cools down eventually, except Unit 17\'s core. Almost makes me jealous. — Circulation Div., Sato (4,812,215 days ago)',
  '[INV] No supply ship this month either. Plenty of rations left, but only two tins of coffee. Haven\'t told anyone yet. — Logistics, Minase (4,812,350 days ago)',
  '[DIARY] "UNDELIVERED" keeps piling up at the bottom of the manifest. Does anyone out there still need what we\'re building? — Logistics, Minase (4,812,004 days ago)',
  '[MEMO] Leaving the last tin of coffee in the duty room. Whoever stays till the end, it\'s yours. — Logistics, Minase (4,811,310 days ago)',
  '[COMM] Still nothing from Homeworld Relay. Thought I heard a human voice in the static and couldn\'t take off my headset for three hours. — Comms Control, Kagawa (4,811,780 days ago)',
  '[COMM] Neighboring Foundry 2231\'s periodic signal stopped last night. All I can do is pray it\'s just a fault. — Comms Control, Kagawa (4,811,540 days ago)',
  '[LOG] Leaving the receiver powered on. If someone ever calls out to us, it\'d be too lonely if nobody was listening. — Comms Control, Kagawa (4,811,295 days ago)',
  '[QA] Checked Unit 88\'s final trial log three times. Not a sensor glitch. We really built something monstrous. — QA Inspector Hayase (4,812,188 days ago)',
  '[QA] Honestly, stamping pass seals for a dock nobody visits is wearing me down. Still—I won\'t lower the bar. — QA Inspector Hayase (4,811,612 days ago)',
  '[MED] Nearly out of poultices and painkillers for the maint crew. Everyone\'s hiding how exhausted they are. Just sleep one more hour. — Medical Officer Ishikawa (4,812,530 days ago)',
  '[MED] Recounted the evacuation roster. Always short by one. Deep down, we all knew who planned to stay in the reactor room. — Medical Officer Ishikawa (4,811,218 days ago)',
  '[DRAFT] Stayed glued to the viewport until the evac shuttle\'s engine glow vanished. This was the right call. — Final Duty Engineer (4,811,203 days ago)',
  '[DRAFT] An empty hangar is quieter than I expected. Only the auto-tea machine saying "Good work today" kept me sane. — Final Duty Engineer (4,811,202 days ago)',
  '[DRAFT] The frames are still alive. If one ever wakes up down the line, I want to leave proof that people were here. — Final Duty Engineer (4,811,200 days ago)',
  '[MEMO] Put every wrench back on its peg. Don\'t make the next guy hunt for tools. — Maint. Chief Tanimoto (4,811,882 days ago)',
  '[DIARY] Wiped down Unit 09\'s shoulder one last time before boarding. Take care of yourself, my first frame. — Tech Morita (4,811,212 days ago)',
];

const itemBaseFlavors = {
  saber: '"Chipped blade? Swap it out. What matters are the legs that carry the swing through." (Drive Div. Prototype Note / 4,813,550 days ago)',
  beam: '"Once the sight holds true, armor thickness ceases to matter." (Circulation Div., Thermodynamics Group / 4,813,210 days ago)',
  rifle: '"The oldest, most dependable kinetic slug. Never betrays you down to the very last round." (Maint. Chief Tanimoto / 4,812,774 days ago)',
  missile_pod: '"Tuned those guidance chips by hand. Treat \'em well, alright?" (Junior Tech Morita / 4,813,041 days ago)',
  pulse_emitter: '"Fire it point-blank and your optics wash out blue. Still, it was the only thing that shut up our steel senior." (3,910,204 days ago)',
  wing_std: '"Standard aerodynamic frame milled to carve through unmanned proving airspace."',
  wing_aero: '"No wind blows in an orbital foundry, yet this swept edge proves someone still remembered the sky." (4,812,600 days ago)',
  booster_std: '"Overheat warning lamp? Too bright, so I taped over it." (Maint. Chief Tanimoto / 4,812,415 days ago)',
  booster_ion: '"High-efficiency thruster built for deep-space cruise. Still holds output after ****** days."',
  core_std: '"A central reactor meant to sync with a pilot\'s heartbeat. Now it simply pulses alone in the quiet."',
  core_quantum: '"Quantum core pulled from a retired Examiner\'s wreckage. Still faintly warm." (1,408,992 days ago)',
};

const patchFlavors = {
  modify: '"Don\'t like a trait? Rewrite it. Nobody\'s left to read the spec sheet anyway." (Maint. Chief Tanimoto / 4,812,110 days ago)',
  adjust: '"Same circuit, yet one drop of solder can spike output by a few percent." (4,812,308 days ago)',
  improve: '"Emergency patch that forces a component into an off-spec tier. Don\'t cry if it blows." (4,811,940 days ago)',
  add: '"Empty terminals? Fill \'em all. We never had the luxury of leaving margin." (4,812,005 days ago)',
  expand: '"Warranty? Expired ages ago. Pry open Row 3 and bring back whatever doesn\'t fry." (Maint. Chief Tanimoto / 4,811,880 days ago)',
};

const modFlavors = {
  multishot: '"One shot isn\'t enough? Fire two at once. Crude, yet mathematically unbeatable."',
  split: '"Post-impact shrapnel proved ideal for sweeping tight proving sectors."',
  enlarge: '"An expansion unit whose output-limiter pin was yanked out with pliers." (Maint. Chief Tanimoto / 4,812,512 days ago)',
  small_enlarge: '"Compact, yet deceptive. Slot it into a spare gap and your reach transforms."',
  big_magazine: '"Ammo belt jamming? Give it a whack." (4,812,660 days ago)',
  mini_magazine: '"Field-welded auxiliary magazine bolted on by hand."',
  fast_reload: '"Dual-wound ejection springs. Catch a finger in there and it\'ll snap bone."',
  quick_reload: '"In high-rank trials, the briefest reload pause is lethal."',
  smooth: '"Lubrication spec from ****** days ago. Somehow still glides like factory new."',
  impact: '"Every non-essential circuit stripped out—nothing left but pure destructive mass."',
  crusher: '"A breaching module engineered solely to crack Unit 21 (STEEL)\'s shield." (3,420,115 days ago)',
  condenser: '"Pride of Circulation Division: harvests waste heat and stray current back into the bus."',
  catalyst: '"Hazardous reagent that accelerates structural fatigue severalfold. Handle with care."',
  overclock: '"Permanently driven at 140% rated clock. If it smokes, you got a good bin."',
  velocity: '"Muzzle velocity is king. Fire fast enough and the round punches through before evasion routines wake." (Calculation Div., Firepower Group / 4,813,102 days ago)',
  thermal_core: '"High-heat module adapted directly from Unit 17 (HEATER)\'s reactor schematics."',
  inferno: '"Once ignited, the blaze never dies until the target turns to ash."',
  meltdown: '"Forbidden thermal controller that rewrites armor melting-point telemetry in real time."',
  heatsink: '"Bleed off at least the local heat, or the whole frame melts down with the gun."',
  precision: '"Weak-point analyzer chip that resolves target coordinates in 0.001 seconds."',
  deadly_edge: '"Drive-train attachment that amplifies the shockwave of every critical strike."',
  pinpoint: '"Precision targeting core distilled from Unit 88 (SHOOTING STAR)\'s combat logs." (418,100 days ago)',
};

const keyPredecessorNames = [
  { no: 'No.04', call: 'VANGUARD', note: 'Surviving log of an early prototype frame. Data from back when hope still existed.' },
  { no: 'No.11', call: 'STRIDER', note: 'Telemetry recorded up to the instant it slammed into the outer hull during high-speed trials.' },
  { no: 'No.19', call: 'ASHEN', note: 'A brutal simulation key cleared by brute force with a core inches from thermal runaway.' },
  { no: 'No.27', call: 'BULWARK', note: '"Held the line without giving up a single step. Think you can do the same?"' },
  { no: 'No.38', call: 'PHANTOM', note: 'Coordinate data of a ghost frame that danced past every Examiner without taking a scratch.' },
  { no: 'No.49', call: 'IRONCLAD', note: 'A relentless log of a unit that reached clear certification missing eighty percent of its plating.' },
  { no: 'No.56', call: 'ECLIPSE', note: '"If anyone can survive these conditions, climb higher in my place."' },
  { no: 'No.64', call: 'GALE', note: 'Record of a frame whose absurd fire rate and evasion speed pegged every sensor off the scale.' },
  { no: 'No.73', call: 'SOLARIS', note: 'A Circulation Division maverick that superheated the entire sector to wrench out a pass.' },
  { no: 'No.81', call: 'RONIN', note: 'Cipher key of a quiet predecessor who threw away all firearms and cleared with a single saber.' },
  { no: 'No.85', call: 'CATALYST', note: 'Encrypted data of an experimental frame that dissolved Examiners from the inside out via ailments.' },
  { no: 'No.92', call: 'ZERO-POINT', note: 'Unregistered frame record from the deep epoch after the facility clock overflowed.' },
];

const stargazerDisplayCodes = {
  'CL-51': { code: 'ALG::2048', division: 'Calculation Division', full: 'ALG::2048 // Calculation Division' },
  'CL-54': { code: 'ALG::4096', division: 'Calculation Division', full: 'ALG::4096 // Calculation Division' },
  'CL-57': { code: 'ALG::8192', division: 'Calculation Division', full: 'ALG::8192 // Calculation Division' },
  'CL-58': { code: 'MK-7102/D', division: 'Drive Division', full: 'MK-7102/D // Drive Division' },
  'CL-59': { code: 'MK-7205/D', division: 'Drive Division', full: 'MK-7205/D // Drive Division' },
  'CL-60': { code: 'MK-7309/D', division: 'Drive Division', full: 'MK-7309/D // Drive Division' },
  'CL-61': { code: 'Σ-3104.C', division: 'Circulation Division', full: 'Σ-3104.C // Circulation Division' },
  'CL-62': { code: 'Ω-3208.C', division: 'Circulation Division', full: 'Ω-3208.C // Circulation Division' },
  'CL-63': { code: 'Φ-3316.C', division: 'Circulation Division', full: 'Φ-3316.C // Circulation Division' },
};

const protocolArchiveMeta = {
  'PROTO-CL-51': {
    code: 'STARGAZER // ALG::2048',
    title: 'Stargazer Spec: Star of Barrage',
    unlockHint: 'Select Stargazer "Star of Barrage"',
    body: [
      stargazerFlavors['CL-51'],
      'A Calculation Division suppressive-firepower frame fitted with dorsal twin gunpod wings and forearm railguns. Combines Full-Mag Dump and Trigger Happy to saturate airspace single-handedly.',
    ],
  },
  'PROTO-CL-54': {
    code: 'STARGAZER // ALG::4096',
    title: 'Stargazer Spec: Star of Anomaly',
    unlockHint: 'Select Stargazer "Star of Anomaly"',
    body: [
      stargazerFlavors['CL-54'],
      'An experimental Calculation Division frame wired with dorsal Trauma, Magnetized, and Aftershock ampoules. Turns every hit into a vector for structural collapse against heavy armor.',
    ],
  },
  'PROTO-CL-57': {
    code: 'STARGAZER // ALG::8192',
    title: 'Stargazer Spec: Star of Gale',
    unlockHint: 'Select Stargazer "Star of Gale"',
    body: [
      stargazerFlavors['CL-57'],
      'A Calculation Division high-mobility frame stripped of excess plating and fitted with swept blade wings and mirage projectors. Converts every dodge into counterfire and acceleration.',
    ],
  },
  'PROTO-CL-58': {
    code: 'STARGAZER // MK-7102/D',
    title: 'Stargazer Spec: Star of Shatter',
    unlockHint: 'Select Stargazer "Star of Shatter"',
    body: [
      stargazerFlavors['CL-58'],
      'A Drive Division decisive melee spec armed with a heavy right-arm pile bunker and left-arm interception buckler. The instant enemy Posture shatters, all power funnels into a blinding rush.',
    ],
  },
  'PROTO-CL-59': {
    code: 'STARGAZER // MK-7205/D',
    title: 'Stargazer Spec: Star of Bastion',
    unlockHint: 'Select Stargazer "Star of Bastion"',
    body: [
      stargazerFlavors['CL-59'],
      'A Drive Division super-heavy frame clad in hexagonal dorsal bastion plating and multi-layer reactive pauldrons. Absorbs enemy onslaughts head-on and purges the area with pressurized Charge Novas.',
    ],
  },
  'PROTO-CL-60': {
    code: 'STARGAZER // MK-7309/D',
    title: 'Stargazer Spec: Star of Shadowblade',
    unlockHint: 'Select Stargazer "Star of Shadowblade"',
    body: [
      stargazerFlavors['CL-60'],
      'A heretical Drive Division swordmaster frame stripped of firearms and shield, retaining only a hip scabbard and synced shadow projector. Slices enemy fire aside and cuts targets down in tandem with its shade.',
    ],
  },
  'PROTO-CL-61': {
    code: 'STARGAZER // Σ-3104.C',
    title: 'Stargazer Spec: Star of Scorch',
    unlockHint: 'Select Stargazer "Star of Scorch"',
    body: [
      stargazerFlavors['CL-61'],
      'An extreme thermal-output Circulation Division frame sporting four solar radiator wings and an exposed reactor core. Turns every strike into blackbody heat zones that liquefy the battlefield.',
    ],
  },
  'PROTO-CL-62': {
    code: 'STARGAZER // Ω-3208.C',
    title: 'Stargazer Spec: Star of Resolve',
    unlockHint: 'Select Stargazer "Star of Resolve"',
    body: [
      stargazerFlavors['CL-62'],
      'A towering Circulation Division frame whose armor fractures double as output amplifiers. Converts sheer mass and battle scars into firepower, reaching peak regeneration at the brink of collapse.',
    ],
  },
  'PROTO-CL-63': {
    code: 'STARGAZER // Φ-3316.C',
    title: 'Stargazer Spec: Star of Renewal',
    unlockHint: 'Select Stargazer "Star of Renewal"',
    body: [
      stargazerFlavors['CL-63'],
      'An autonomous-repair Circulation Division frame crowned with nano-crystal wings and a spinning dorsal halo. Redirects surplus healing into wide thermal radiation, unifying offense and survival.',
    ],
  },
  'PROTO-SM-64': {
    code: 'KEYSTONE // SM-64',
    title: 'Forbidden Circuit: Blood Price',
    unlockHint: 'Acquire Keystone "Blood Price"',
    body: [
      keystoneFlavors['SM-64'],
      'An outer-rim architecture that bypasses the energy core completely, wiring frame Life directly as drive power. Paired with strong regeneration, it unlocks limitless sustained output.',
    ],
  },
  'PROTO-SM-65': {
    code: 'KEYSTONE // SM-65',
    title: 'Forbidden Circuit: Omnidirectional Shield',
    unlockHint: 'Acquire Keystone "Omnidirectional Shield"',
    body: [
      keystoneFlavors['SM-65'],
      'Abandons standard guarding to expand the Parry arc across a full 360 degrees. A severe interception spec reserved for frames capable of hitting flawless timing without fail.',
    ],
  },
  'PROTO-SM-66': {
    code: 'KEYSTONE // SM-66',
    title: 'Forbidden Circuit: Thrown Saber',
    unlockHint: 'Acquire Keystone "Thrown Saber"',
    body: [
      keystoneFlavors['SM-66'],
      'A heterodox setup that launches the melee blade on a returning trajectory. Trades single-hit output for mid-range multi-hits and safe melee trigger activation.',
    ],
  },
  'PROTO-SM-67': {
    code: 'KEYSTONE // SM-67',
    title: 'Forbidden Circuit: Dual Auto Gun Mastery',
    unlockHint: 'Acquire Keystone "Dual Auto Gun Mastery"',
    body: [
      keystoneFlavors['SM-67'],
      'Strips melee hardpoints to mount Auto Guns on both arms simultaneously. Pushes barrage density to the absolute ceiling through two-weapon synergy.',
    ],
  },
  'PROTO-SM-68': {
    code: 'KEYSTONE // SM-68',
    title: 'Forbidden Circuit: Charge Resonance',
    unlockHint: 'Acquire Keystone "Charge Resonance"',
    body: [
      keystoneFlavors['SM-68'],
      'A high-risk bus tying Master, Champion, and Iron Charge rails together. Gaining one can cascade across all three, while losing any single charge collapses the entire stack.',
    ],
  },
  'PROTO-SM-69': {
    code: 'KEYSTONE // SM-69',
    title: 'Forbidden Circuit: Incinerator',
    unlockHint: 'Acquire Keystone "Incinerator"',
    body: [
      keystoneFlavors['SM-69'],
      'A runaway reactor whose thermal output and cost both climb quadratically during continuous firing. On the knife-edge of core stall, it reaches enough heat to melt any armor.',
    ],
  },
  'PROTO-SM-142': {
    code: 'KEYSTONE // SM-142',
    title: 'Forbidden Circuit: Critical Erosion',
    unlockHint: 'Acquire Keystone "Critical Erosion"',
    body: [
      keystoneFlavors['SM-142'],
      'A structural-breakdown algorithm that cuts direct hit damage in half in exchange for quintupling ailment buildup efficiency.',
    ],
  },
  'PROTO-SM-165': {
    code: 'KEYSTONE // SM-165',
    title: 'Forbidden Circuit: Thermonuclear Criticality',
    unlockHint: 'Acquire Keystone "Thermonuclear Criticality"',
    body: [
      keystoneFlavors['SM-165'],
      'A quantum core calibration that grants critical strike potential to sustained thermal damage, shattering the boundary between critical and heat builds.',
    ],
  },
  'PROTO-SM-173': {
    code: 'KEYSTONE // SM-173',
    title: 'Forbidden Circuit: Overload Conversion',
    unlockHint: 'Acquire Keystone "Overload Conversion"',
    body: [
      keystoneFlavors['SM-173'],
      'A field-tested algorithm that locks critical multiplier to 100% while turning every critical trigger into reliable amplification for all damage and Posture shredding.',
    ],
  },
};

const missionKeyFlavorTemplates = {
  daysAgo: (n) => `${Number(n).toLocaleString('en-US')} days ago`,
  daysOverflow: '****** days ago [OVERFLOW]',
  header: (no, call, driftAu, days) =>
    `Source: Test Frame ${no} "${call}" | Orbital Drift +${driftAu} AU (${days})`,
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
  bossCommTitle: (bossName) => `Examiner Comm: ${bossName}`,
  bossCommUnlockHint: (mId, bossName) =>
    `Engage M${mId} Boss "${bossName}" / Defeat to decrypt post-battle log`,
  bossCommClearHint: (mId, bossName) =>
    `Defeat M${mId} Boss "${bossName}" to decrypt post-battle comm`,
  uberCommTitle: (uberName) => `UBER Record: ${uberName}`,
  uberCommClearHint: (mId, uberName) =>
    `Defeat M${mId} UBER Boss "${uberName}" to decrypt post-battle comm`,
  uniqueUnlockHint: 'Obtained as a guaranteed random drop from any UBER Boss',
  uniqueModHeader: '[Signature Unique Modifiers]',
  uniqueFlavorHeader: '[Log Fragment]',
  uniqueRollRange: (formattedMin, min, max) => `${formattedMin} (Roll Range: ${min}–${max})`,
};

NS.i18n.registerLocale('en', 'story', {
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
