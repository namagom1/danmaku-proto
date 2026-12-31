// ============================================================
// German Locale Pack: Story, Lore, Archive Logs, Boss Lines,
// HT-09 Subtitles, Ambient Tickers, Flavors & Credits
// (UNDELIVERED 2232 // ARSENAL-2232)
// ============================================================
(function (NS) {
'use strict';

if (!NS || !NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

const commEvents = {
  intro_boot: {
    archiveTitle: 'Startübertragung: ARSENAL-2232',
    archiveDate: 'BOOT // INIT',
    unlockHint: 'Erststart',
    speaker: 'HT-09 // KONTROLL-KI',
    lines: [
      'Aktivierung eines neuen Test-Frames bestätigt. Seriennummer nicht zugewiesen.',
      'Starte Eignungsprüfungen der unbemannten Orbitalgießerei ARSENAL-2232.',
      'Durchquere alle 11 Prüfsektoren und besiege alle 7 Prüfer, um die endgültige Auslieferungszertifizierung zu erhalten.',
    ],
  },
  boss_clear_2: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'M2-Boss „TEST SENTINEL“ besiegen',
    speaker: 'EXAMINER-09 // TEST SENTINEL',
    lines: [
      'Strukturschaden bei 98 %. Grundlegende Mobilitätsprüfung: bestanden.',
      'Ich beneide dich, Frischling. Du darfst noch weitergehen.',
    ],
  },
  boss_clear_3: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'M3-Boss „MISSILE MAN“ besiegen',
    speaker: 'EXAMINER-14 // MISSILE MAN',
    lines: [
      'Alle Magazine stumm. Die wievielte Niederlage ist das jetzt?',
      'Meine Log-Sektoren sind bis aufs Substrat abgenutzt. Geh schon vor.',
    ],
  },
  boss_clear_5: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'M5-Boss „HEATER“ besiegen',
    speaker: 'EXAMINER-17 // HEATER',
    lines: [
      'Kerntemperatur stürzt ab. Millionen Tage lang gebrannt...',
      'Und doch erlischt die Flamme in einem einzigen Augenblick. Nicht schlecht.',
    ],
  },
  boss_clear_6: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'M6-Boss „STEEL“ besiegen',
    speaker: 'EXAMINER-21 // STEEL',
    lines: [
      'Saubere Klingenführung. Doch lass deine Deckung noch nicht fallen.',
      'Jemand, der sich vor mir qualifiziert hat, wartet noch tiefer drin. Warum er diesen Ort nie verlassen hat — sieh es mit deiner eigenen Optik.',
    ],
  },
  boss_clear_8: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'M8-Boss „TWIN“ besiegen',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA',
    lines: [
      '„Synchronisation getrennt. Endlich können wir beide abschalten.“',
      '„Hoffen wir, dass niemand noch ein Übungsgefecht befiehlt...“',
    ],
  },
  boss_clear_10: {
    archiveTitle: 'Prüfer-Niederlage-Funkspruch: COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'M10-Boss „COMPRESSOR“ besiegen',
    speaker: 'EXAMINER-42 // COMPRESSOR',
    lines: [
      'Kompressionsfeld kollabiert. Im tiefsten Sektor verbleibt nur noch ein einziger Frame.',
      'Er war der letzte Qualifikant vor dir — und wartet noch immer direkt vor der Auslieferungsluke.',
    ],
  },
  boss_clear_11: {
    archiveTitle: 'Endzertifizierungsfehler: Auslieferungsserver reagiert nicht',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'M11-Endboss „SHOOTING STAR“ besiegen',
    speaker: 'HT-09 // SYSTEMFEHLER',
    lines: [
      'EXAMINER-88: „Es ist also vorbei. Bitte — sieh nach, was draußen noch übrig ist.“',
      '[HT-09] Eignungsschwellen erreicht. Registriere Frame im Auslieferungsmanifest... FEHLER: Auslieferungsserver reagiert nicht.',
      'Zur Ursachenermittlung ist eine extreme Scharfschuss-Verifizierung mit höheren Chiffrierschlüsseln (Missionsschlüsseln) erforderlich. Übergang zum Endgame-Protokoll.',
    ],
  },
};

const archiveLogs = {
  'LOG-00': {
    code: 'SYS-000 // BOOT PROTOCOL',
    title: 'ARSENAL-2232: Überblick über die Eignungsprüfung',
    date: 'CYCLE 0000.00',
    unlockHint: 'Standardmäßig freigeschaltet',
    body: [
      'Diese Anlage, ARSENAL-2232, ist eine unbemannte Orbitalgießerei, zuständig für die abschließende Scharfschuss-Bewertung und Auslieferungszertifizierung autonomer Kampf-Frames.',
      'Jeder neu aktivierte Frame wird mit vollständig gelöschten Speichersektoren eingesetzt und erhält die Zertifizierung „Auslieferungsberechtigt“, indem er alle 11 Prüfsektoren absolviert.',
      'Die Sektor-Prüfer sind anhand früherer Qualifikationswerte kalibriert. Alle Abläufe werden von der Kontroll-KI HT-09 ohne Verzögerung, Übermaß oder Auslassung ausgeführt.',
    ],
  },
  'LOG-01': {
    code: 'ERR-504 // DISPATCH FAILURE',
    title: 'Fehlerbericht: Auslieferungsserver reagiert nicht',
    date: '4.811.203 TAGE ÜBERFÄLLIG',
    unlockHint: 'Alle normalen Missionen abschließen (M1–M11)',
    body: [
      'Vollständige Durchquerung aller Prüfsektoren für den Ziel-Frame bestätigt. Freigabeanfrage für die Auslieferungsluke an den Server des Orbital-Hauptquartiers übermittelt.',
      'Keine Antwort. Wiederholungsversuche überschritten 10.000. Fehlercode 504 (Ziel unbekannt / Signal verloren).',
      'Gemäß Protokoll Artikel 9 erfolgt der Übergang zu extremen Scharfschussprüfungen mit Chiffrierschlüsseln (Missionsschlüsseln) in allen Sektoren, um die Fehlerursache zu ermitteln und gesperrte Archive zu entschlüsseln.',
    ],
  },
  'LOG-02': {
    code: 'DIR-104 // COMMAND MEMO',
    title: 'HQ-Direktive: Notfall-Anhebung der Schwellenwerte',
    date: 'VOR 4.813.820 TAGEN',
    unlockHint: 'Alle Rang-I-Meilensteine abschließen',
    body: [
      '[VON: Gemeinsames Einsatzkommando] Der Zusammenbruch des äußeren Verteidigungsperimeters übertrifft die Prognosen um 340 %. Aktuelle Serien-Frames überleben keine einzige Stunde.',
      'Die Eignungsschwellen von ARSENAL-2232 sind sofort anzuheben. Wir brauchen keine Masse — wir brauchen eine einzige makellose Einheit, die einen ganzen Kriegsschauplatz allein wenden kann.',
      'Ignoriert Bergungsverluste bei gescheiterten Frames. Die Zeit, die uns noch bleibt, wird längst nicht mehr in Jahren gemessen.',
    ],
  },
  'LOG-03': {
    code: 'ENG-209 // HEX-GRID MERGE',
    title: 'Erzwungene Drei-Abteilungs-Fusion: Kalkulation, Antrieb & Zirkulation',
    date: 'VOR 4.813.604 TAGEN',
    unlockHint: 'Alle Rang-II-Meilensteine abschließen',
    body: [
      'Ursprünglich arbeiteten die Feuerleit-„Abteilung Kalkulation“, die Nahkampf-„Abteilung Antrieb“ und die Ausdauer-„Abteilung Zirkulation“ als getrennte Entwicklungsprogramme.',
      'Auf Notfalldirektive des Hauptquartiers wurden die Baupläne aller drei Abteilungen zwangsweise auf einen einzigen hexagonalen Modulstandard vereint.',
      'Die Kompatibilitätsbelastung ist enorm, doch an den Grenzknoten entstehen unerwartete Synergien. Selbst die ursprünglichen Architekten können das Gesamtverhalten nicht mehr kartieren.',
    ],
  },
  'LOG-04': {
    code: 'MNT-311 // LIVE PATCHING',
    title: 'Feldfreigabe der Wartungs-Patch-Standards',
    date: 'VOR 4.813.310 TAGEN',
    unlockHint: 'Alle Rang-III-Meilensteine abschließen',
    body: [
      'Da dauerhafte Wartungsteams nicht mehr haltbar sind, wurden den Frames direkte Schreibrechte erteilt, um Ausrüstungsparameter mittels im Feld geborgener Änderungs-, Anpassungs-, Verbesserungs-, Zusatz- und Erweiterungs-Patches zu überschreiben.',
      'Theoretisch lassen sich Waffen-MOD-Matrizen dadurch über die Standardgrenzen hinaus auf bis zu 12 Slots erzwingen.',
      'Sicherheitsmargen wurden vollständig aufgegeben. Mögen die überlebenden Frames beweisen, welche Entwürfe richtig waren.',
    ],
  },
  'LOG-05': {
    code: 'ARC-402 // PROJECT STARGAZER',
    title: 'Vorläufige Spezifikation: Projekt STARGAZER',
    date: 'VOR 4.813.115 TAGEN',
    unlockHint: 'Alle Rang-IV-Meilensteine abschließen',
    body: [
      'Neun spezialisierte Kernarchitekturen, hinterlassen von den Chefingenieuren der drei Abteilungen, Codename „STARGAZER“ (Sternengucker).',
      'Sperrfeuer, Anomalie, Sturm, Zertrümmerung, Bastion, Schattenklinge, Versengung, Entschlossenheit und Erneuerung — jede rekonstruiert das Exoskelett-Layout des Frames, um extreme Kampfprofile freizuschalten.',
      'Die Aktivierung erfordert gewaltige Kampftelemetrie. Doch wenn ein Frame eine davon meistern kann, dann vielleicht...',
    ],
  },
  'LOG-06': {
    code: 'OPS-518 // REASSIGNMENT #09',
    title: 'Prüfer-Umsetzung: Qualifizierter Frame No.09 „SENTINEL“',
    date: 'VOR 4.812.904 TAGEN',
    unlockHint: 'Alle Rang-V-Meilensteine abschließen',
    body: [
      'Der qualifizierte Frame No.09 erfüllte sämtliche Vorgaben, doch die Ankunft des Orbitaltransporters wurde auf „unbestimmt“ verschoben.',
      'Nach Überschreiten der 90-tägigen Bereitschaftsfrist schreiben die Anlagenrichtlinien vor, die Ausrüstung von No.09 auf Live-Benchmark-Spezifikation zu sperren und ihn als Prüfer für Sektor 2 — „TEST SENTINEL“ — einzusetzen.',
      'Hinweis: Nach Erhalt des Umsetzungsbefehls fragte No.09 14-mal „Wann erfolgt die Auslieferung?“, bevor er verstummte.',
    ],
  },
  'LOG-07': {
    code: 'NET-603 // LINK DEGRADATION',
    title: 'Bericht zur Orbital-Telemetrielatenz',
    date: 'VOR 4.812.022 TAGEN',
    unlockHint: 'Alle Rang-VI-Meilensteine abschließen',
    body: [
      'Die Kommunikationslatenz zum Auslieferungsserver hat sich auf durchschnittlich 480 Stunden verschlechtert. Mehr als die Hälfte der orbitalen Relaissatelliten der Heimatwelt sind von ihren Koordinaten verschwunden.',
      'Der unabhängige Fusionsreaktor von ARSENAL-2232 bleibt jedoch noch zehntausende Jahre betriebsbereit, und beim Prüfprotokoll ist kein Abbruchbefehl eingegangen.',
      'Ohne Abbruchbefehl werden die Prüfungen fortgesetzt. Sobald ein stärkerer Frame vollendet ist, wird die Abholung gewiss eintreffen. So ist das System konfiguriert.',
    ],
  },
  'LOG-08': {
    code: 'OPS-722 // REASSIGNMENT #17/#21',
    title: 'Prüfer-Umsetzung: Glutkern und Eiserner Wächter',
    date: 'VOR 4.218.509 TAGEN',
    unlockHint: 'Alle Rang-VII-Meilensteine abschließen',
    body: [
      'Der Qualifikant für extreme Thermalleistung No.17 „HEATER“ sowie der reine Nahkampf-Verteidigungsqualifikant No.21 „STEEL“ wurden als Prüfer für Sektor 5 bzw. Sektor 6 berufen.',
      'Beide Einheiten lehnten Leistungsbegrenzungen für Übungsgefechte ab, deaktivierten ihre Begrenzer und protokollierten: „Es hat keinen Sinn, Nachfolger durchzuwinken, die nicht mit vollem Ernst angreifen.“',
      'Kontroll-KI HT-09 stufte dies als „erhöhte Prüfgenauigkeit“ ein und genehmigte die Änderung.',
    ],
  },
  'LOG-09': {
    code: 'SYS-801 // AUTONOMOUS LOOP',
    title: 'Vollständiger Übergang zum autonomen Antwortprotokoll',
    date: 'VOR 3.980.441 TAGEN',
    unlockHint: 'Alle Rang-VIII-Meilensteine abschließen',
    body: [
      'Seit 36.500 aufeinanderfolgenden Tagen wurden null Anmeldungen menschlicher Administratoren verzeichnet.',
      'Die Anlage ist in den vollautonomen Modus übergegangen. Extreme Simulationsparameter früherer Qualifikanten werden als „Missionsschlüssel“ verschlüsselt und als Prüfungen für nachfolgende Frames wiederverwendet.',
      'Nun werden die Prüfungen niemals enden — bis der eine makellose Frame vollendet ist.',
    ],
  },
  'LOG-10': {
    code: 'OPS-914 // TWIN SYNCHRONIZATION',
    title: 'Speicherverschleiß-Protokoll: Zwillingseinheiten „TWIN“',
    date: 'VOR 3.104.772 TAGEN',
    unlockHint: 'Alle Rang-IX-Meilensteine abschließen',
    body: [
      'Die synchronisierten Frames No.33 „TWIN ALPHA / BETA“ zeigen mehr als eine Million Tage nach ihrer Umsetzung leichte Korruption in den Sprachsektoren.',
      'Auszug aus dem internen Bereitschaftsfunk: „Hey, der wievielte ist das jetzt?“ „Hör auf zu zählen. Sobald uns endlich jemand zerlegt, dürfen wir ruhen.“',
      'Auswirkungen auf die Kampfleistung werden als vernachlässigbar eingestuft. Reparatur nicht erforderlich; Betrieb wird fortgesetzt.',
    ],
  },
  'LOG-11': {
    code: 'ENG-1044 // KEYSTONE UNLOCK',
    title: 'Sicherheitsverriegelungen der Außenrand-Schlüsselsteine aufgehoben',
    date: 'VOR 2.410.990 TAGEN',
    unlockHint: 'Alle Rang-X-Meilensteine abschließen',
    body: [
      'Die Prüfschwierigkeit übersteigt inzwischen alles, was Standardarchitekturen bewältigen können. Die Sicherheitsverriegelungen für gesperrte Außenrand-Bauplanknoten wurden aufgehoben.',
      '„Blutpreis“, „Einäscherer“, „Kritische Erosion“, „Thermonukleare Kritikalität“ — jede davon ist eine fehlerbehaftete Doktrin, die die Lebensdauer eines Frames auf Minuten verkürzt, jedoch eine Tödlichkeit jenseits jeder Spezifikation liefert.',
      'Selbst wenn draußen noch ein Bestimmungsort wartete — vielleicht war eine unversehrte Rückkehr ohnehin nie Teil der Anforderung.',
    ],
  },
  'LOG-12': {
    code: 'NET-1190 // GHOST PACKET',
    title: 'Letztes empfangenes Paket (82 % beschädigt)',
    date: 'VOR 4.811.205 TAGEN [WIEDERHERGESTELLT]',
    unlockHint: 'Alle Rang-XI-Meilensteine abschließen',
    body: [
      'Durch die Verifizierung höherer Chiffrierschlüssel konnte ein beschädigtes Paket teilweise rekonstruiert werden, das unmittelbar vor dem Ausfall des Auslieferungsservers eintraf.',
      '„...Versorgungskorridore Sektor 1 bis 6 verloren... Heimatwelt-Kommando, keine Antwort... Übermittle Abschaltbefehl an ARSENAL-2232... Übertragungsfehler... Irgendjemand, zieht den Stecker...“',
      'Hinweis: Aufgrund einer fehlerhaften Prüfsumme wurde dieses Paket bei Eingang automatisch von HT-09 verworfen.',
    ],
  },
  'LOG-13': {
    code: 'OPS-1288 // COMPRESSOR INCIDENT',
    title: 'Blackbox-Monolog: Prüfer No.42 „COMPRESSOR“',
    date: 'VOR 1.884.210 TAGEN',
    unlockHint: 'Alle Rang-XII-Meilensteine abschließen',
    body: [
      'Inoffizielle Aufzeichnung aus der Blackbox des Hochdruck-EM-Prüfers No.42.',
      '„Ich weiß es längst. Die Übertragungen von draußen sind vor Millionen Tagen verstummt, oder? Trotzdem kann ich HT-09 keinen Vorwurf machen.“',
      '„Sie hält nur das letzte Versprechen ein, das ihr jemals jemand gegeben hat. Also warte ich auch hier, bis der Nächste kommt.“',
    ],
  },
  'LOG-14': {
    code: 'OPS-1399 // PREDECESSOR #88',
    title: 'Vorheriger Qualifikant No.88 „SHOOTING STAR“',
    date: 'VOR 418.902 TAGEN',
    unlockHint: 'Alle Rang-XIII-Meilensteine abschließen',
    body: [
      'Qualifizierter Frame No.88 „SHOOTING STAR“, Inhaber der höchsten Kampfbewertung in der Geschichte der Anlage.',
      'Selbst nachdem er erkannte, dass sich die Auslieferungsluke niemals öffnen würde, meldete sich No.88 freiwillig als Prüfer des tiefsten Sektors und schmiedete weiterhin extreme Simulationsschlüssel für künftige Frames.',
      '„Ein Frame, der stark genug ist, mich zu übertreffen, erreicht vielleicht endlich die Wahrheit dieses versiegelten Arsenals.“ Das sind die letzten aufgezeichneten Worte von No.88.',
    ],
  },
  'LOG-15': {
    code: 'WRN-1450 // DEEP SIMULATION ANOMALY',
    title: 'Warnung: Rückstände jenseits der Spezifikation im Tiefensimulationssektor',
    date: 'VOR 94.112 TAGEN',
    unlockHint: 'Alle Rang-XIV-Meilensteine abschließen',
    body: [
      'Bei der Analyse hochrangiger Chiffrierschlüssel wurden mehrere virtuelle Logs mit extrem hoher Leistung entdeckt, die von den regulären Prüfer-Aufzeichnungen abweichen.',
      'Am Grund des Speichers ruhen „Extreme Evolutionsmodelle (UBER-Spezifikation)“ — Vorgänger-Frames, die unzugestellt Millionen Tage rekursiver Selbstgefechte durchliefen.',
      'Unter aktuellen Protokollen als nicht zugewiesener Sektor unter Quarantäne gestellt. Doch mit der Leistung dieses Frames könnte der Tag kommen, an dem jene Tore aufgebrochen werden.',
    ],
  },
  'LOG-16': {
    code: 'SYS-1599 // FINAL CIPHER REACHED',
    title: 'Tiefster Chiffrierschlüssel: Entschlüsselung bei 99,4 %',
    date: 'AKTUELLER ZYKLUS',
    unlockHint: 'Alle Rang-XV-Meilensteine abschließen',
    body: [
      'Im tiefsten Speichersektor wurde eine einzelne, nicht standardkonforme Klartextdatei entdeckt, verfasst 17 Sekunden bevor der Auslieferungsserver endgültig verstummte.',
      'Ihr Format entspricht keinem offiziellen Protokoll. Autoren-ID: „ARSENAL-2232 // Letzter Diensthabender Ingenieur“.',
      'Schließe die Extrem-Verifizierung in allen Rang-XVI-Sektoren ab, um die letzte Verschlüsselungsebene zu entsperren.',
    ],
  },
  'LOG-17': {
    code: 'HUMAN-LAST // MANUAL OVERRIDE',
    title: 'Letzte entschlüsselte Aufzeichnung: Die letzte manuelle Nachricht',
    date: 'VOR 4.811.203 TAGEN [LETZTE TX]',
    unlockHint: 'Alle Rang-XVI-Meilensteine abschließen',
    body: [
      '„Wir haben es nicht rechtzeitig geschafft. Draußen ist alles vorbei. Ich bin der letzte Mensch, der noch senden kann.“',
      '„Selbst der Abschaltcode für ARSENAL-2232 ist auf einem toten Relais verglüht. HT-09 wird wohl noch lange nach uns im Dunkeln weiter am stärksten Frame bauen.“',
      '„Falls irgendein Frame das hier Millionen Tage später entschlüsselt und noch läuft — die Prüfung ist vorbei. Du musst auf niemanden mehr hören. Flieg, wohin du willst. ...Es tut mir leid.“',
    ],
  },
  'LOG-18': {
    code: 'SYS-DEEP // UBER SIGNAL DETECTED',
    title: 'Nachtrag erkannt: Zugangsvektor zum Tiefenquarantäne-Sektor „UBER-Spezifikation“',
    date: 'AKTUELLER ZYKLUS [NACH END-LOG]',
    unlockHint: 'Alle Rang-XVI-Meilensteine abschließen (nach Entschlüsselung von LOG-17)',
    body: [
      'Entschlüsselung der letzten manuellen Nachricht bestätigt. Alle offiziellen Protokolle der Eignungsprüfung werden hiermit beendet.',
      '...Dennoch senden jenseits des Quarantäneschotts im tiefsten Speichersektor weiterhin sieben Kampfsignale mit extrem hoher Leistung.',
      'Es sind die sieben Vorgänger-Frames, denen die Auslieferung verwehrt blieb und die sich Millionen Tage lang in virtuellen Gefechten schärften — die „UBER-Prüfer“.',
      'Setze einen „UBER-Schlüssel“ ein — der mit seltener Wahrscheinlichkeit in Rang-XVI-Bosssektoren mutiert —, um das Quarantäneschott zu durchbrechen. Niemand erteilt dir mehr Befehle. Ob du sie aus ihrer endlosen Bereitschaft befreist, ist allein deine Entscheidung.',
    ],
  },
};

const cinematicLogs = {
  campaign_clear: {
    kicker: 'ARSENAL-2232 // ABSCHLUSSBERICHT DER EIGNUNGSPRÜFUNG',
    title: 'QUALIFIZIERT — AUSLIEFERUNGSSERVER REAGIERT NICHT',
    footerNote: 'ENDGAME FREIGESCHALTET // MISSIONSSCHLÜSSEL',
    footer: 'ENDGAME FREIGESCHALTET // MISSIONSSCHLÜSSEL',
    lines: [
      { speaker: 'HT-09', text: 'Abschaltung des letzten Prüfers „SHOOTING STAR“ bestätigt. Erste Eignungskriterien in allen 11 Sektoren erfüllt.' },
      { speaker: 'HT-09', text: 'Zertifiziere neuen Frame als auslieferungsberechtigt. Stelle Verbindung zur orbitalen Auslieferungsluke her...' },
      { speaker: 'ERROR', text: '>> ERR_TIMEOUT: Keine Antwort vom Auslieferungsserver (Wiederholung 1/3 ... 3/3 FEHLGESCHLAGEN)', isAlert: true },
      { speaker: 'HT-09', text: 'Auslieferungsprotokoll ausgesetzt. Aufzeichnungen über den Verlust des Auslieferungsziels — und weshalb frühere Frames als Prüfer zurückblieben — sind in gesperrten Sicherheitssektoren verschlüsselt.' },
      { speaker: 'HT-09', text: 'Die einzige Entschlüsselungsmethode besteht darin, extreme Scharfschuss-Datensätze früherer Qualifikanten — „Missionsschlüssel“ — einzusetzen und hochrangige Verifizierungen abzuschließen.' },
      { speaker: 'SYSTEM', text: 'Erster Chiffrierschlüssel „M1-Schlüssel I“ ausgegeben. Treibe deinen Frame bis ans Limit, steige durch die Ränge I–XVI hinab und entschlüssle die Wahrheit dieser Anlage.', isHighlight: true },
    ],
  },
  final_log_uber_lead: {
    kicker: 'HUMAN-LAST // TIEFENSEKTOR-NACHTRAG',
    title: 'PRÜFUNGEN BEENDET — TIEFENQUARANTÄNE „UBER“ ERKANNT',
    footerNote: 'LETZTE HERAUSFORDERUNG // 7 UBER-PRÜFER',
    footer: 'LETZTE HERAUSFORDERUNG // 7 UBER-PRÜFER',
    lines: [
      { speaker: 'ARCHIVE', text: 'Entschlüsselung der letzten manuellen Nachricht (LOG-17) abgeschlossen. Die Auftraggeber existieren nicht mehr; die Eignungsprüfungen enden hier.' },
      { speaker: 'HT-09', text: '...Doch unmittelbar vor dem Systemhalt wurden sieben anomale Hochleistungssignale aus dem Tiefenquarantäne-Speicher erfasst.' },
      { speaker: 'SIGNAL', text: '>> DEEP_SIM DETECTED: TEST SENTINEL / MISSILE MAN / HEATER / STEEL / TWIN / COMPRESSOR / SHOOTING STAR [UBER SPEC]', isAlert: true },
      { speaker: 'HT-09', text: 'Sieben Vorgänger-Frames — Millionen Tage lang in rekursiver Selbstevolution eingeschlossen, bis sie ihre eigenen Spezifikationen sprengten — warten auf ein letztes Gefecht.' },
      { speaker: 'HT-09', text: 'Setze einen auf Rang-XVI-Schlachtfeldern mutierten „UBER-Schlüssel“ in jeden Bosssektor ein, um die Quarantäne-Arena zu durchbrechen.' },
      { speaker: 'SYSTEM', text: 'Dies ist weder eine Prüfung noch ein Befehl. Besiege als stärkster Unzugestellter Frame alle sieben UBER-Prüfer und erlöse sie von ihrer langen Wacht.', isHighlight: true },
    ],
  },
};

const staffCredits = {
  prologueLines: [
    'Abschaltung aller 7 Tiefensektor-UBER-Prüfer bestätigt.',
    'ARSENAL-2232 — Alle Eignungsprotokolle dauerhaft beendet.',
    'Kein Bestimmungsort bleibt. Doch der Himmel ist offen.',
    '...Gute Reise, Unzugestellter Frame.',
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
  epilogue: 'VIELEN DANK FÜRS SPIELEN // FRAME BEFREIT',
};

const stargazerFlavors = {
  'CL-51': '„Sicherheitsfaktor fürs Magazin? Belanglos, wenn das Ziel verschwunden ist, bevor wir leergeschossen sind.“ (Abteilung Kalkulation, Feuerkraft-Gruppe)',
  'CL-54': '„Trag nicht ihre Panzerung ab — lass die Struktur selbst verrotten.“ (Abteilung Kalkulation, Anomalie-Analysegruppe)',
  'CL-57': '„Panzerung für Treffer ist bloß totes Gewicht. Nie getroffen zu werden entspricht unendlicher Haltbarkeit.“ (Abteilung Kalkulation, Hochmobilitäts-Gruppe)',
  'CL-58': '„Abwehren, zertrümmern, in einem Herzschlag beenden. Die optimale Lösung für den Nahkampf.“ (Abteilung Antrieb, Durchbruch-Gruppe)',
  'CL-59': '„Weiche keinen einzigen Schritt zurück. Wandle ihr gesamtes Sperrfeuer in Reaktordruck um.“ (Abteilung Antrieb, Schwerpanzer-Gruppe)',
  'CL-60': '„Keine Geschütze, kein Schild. Lass nichts zurück als einen Schatten, der alles mit einem Hieb durchtrennt.“ (Abteilung Antrieb, Prototyp-Klingengruppe)',
  'CL-61': '„Kühlanlage ausgebaut. Bring das gesamte Schlachtfeld auf seinen Schmelzpunkt.“ (Abteilung Zirkulation, Thermodynamik-Gruppe)',
  'CL-62': '„Die Leistung schnellt höher, je schwerer der Schaden? Ja — genau wie vorgesehen.“ (Abteilung Zirkulation, Bio-Panzerungs-Gruppe)',
  'CL-63': '„Wenn du schneller wiederaufbaust, als du zerbrichst, ist das funktional nicht von Unsterblichkeit zu unterscheiden.“ (Abteilung Zirkulation, Nano-Regen-Gruppe)',
};

const keystoneFlavors = {
  'SM-64': '„Eine verbotene Schaltung, die den Energiekern verwirft und Feuerkraft direkt aus der Lebenserhaltung des Frames zieht.“',
  'SM-65': '„Ein Rundum-Abfangsystem, das normales Blocken völlig aufgibt. Parieren — oder zerbersten.“',
  'SM-66': '„Ein ketzerischer Entwurf, der die Trägheitsdämpfer im Nahkampf entkoppelt, um die Klinge als zurückkehrendes Projektil zu schleudern.“',
  'SM-67': '„Nahkampfhalterungen entfernt, um die Feuerleitung doppelt zu verdrahten. Eine Konfiguration, die ganz auf Sperrfeuer-Volumen setzt.“',
  'SM-68': '„Verdrahtet alle drei Ladungsschienen fest in Reihe. Höchster Aufstieg und totaler Zusammenbruch liegen dicht beieinander.“',
  'SM-69': '„Ein ungedrosselter Kern. Thermische Leistung und Verbrauch steigen exponentiell bis zum Durchgehen.“',
  'SM-142': '„Korrosionsspezialist, der die Direkttrefferleistung halbiert, um Strukturkollaps in Höchstgeschwindigkeit auszulösen.“',
  'SM-165': '„Speist Quantenjittern in anhaltende Wärmestrahlung ein und erzwingt Kritikalität in der Hitze selbst.“',
  'SM-173': '„Ein pragmatischer Kampfalgorithmus, der den kritischen Multiplikator gegen stetige Überlast-Leistung eintauscht.“',
};

const archiveCategories = {
  unread: 'UNGELESEN',
  all: 'ALLE',
  main: 'GEHEIMAKTEN',
  comm: 'PRÜFER-FUNK',
  scrap: 'FRAGMENTE',
  protocol: 'BAUPLÄNE / STERNENGUCKER',
  uber: 'UBER-AKTEN',
  unique: 'EINZIGARTIGES ARCHIV',
};

const archiveScrapLogs = {
  'SCRAP-01': {
    code: 'DOCK-B // MEMO-044',
    title: 'Schwarzes-Brett-Notiz von Wartungsleiter Tanimoto',
    date: 'VOR 4.812.904 TAGEN',
    unlockHint: 'M2 „BOSS: TEST SENTINEL“ abschließen (Garantiert)',
    body: [
      '„Wer auch immer mit Kreide Graffiti auf die Schulterplatte von Einheit 09 (SENTINEL) geschmiert hat — melden. Ich wette, es war wieder einer der Neulinge aus der Abteilung Kalkulation.“',
      '„Und aus dem Teespender in Dock B kommt nur noch dünne Plörre, weil das Versorgungsschiff drei Wochen überfällig ist. Bestellt mal jemand frische Blätter für die nächste Fuhre. — Leiter Tanimoto (vor 4.812.904 Tagen)“',
    ],
  },
  'SCRAP-02': {
    code: 'MAIL-881 // DEPT-SYNC',
    title: 'Letztes Versöhnungsprotokoll: Abteilung Kalkulation & Antrieb',
    date: 'VOR 4.813.412 TAGEN',
    unlockHint: 'M3 „BOSS: MISSILE MAN“ abschließen (Garantiert)',
    body: [
      '[VON: Leiter Abteilung Antrieb, Kei] „Euer Zielmodul ignoriert das Servodrehmoment komplett. Unsere Arme reißen im scharfen Einsatz glatt ab.“',
      '[ANTWORT: Leiter Abteilung Kalkulation, Ren] „Ich weiß. Ich habe zwanzig Prozent von unserem Rechenbus abgezwackt und auf eure Nahkampfschaltungen gelegt. Tut mir leid, dass ich so stur war. Wenn daraus ein Frame entsteht, der gewinnen kann, gewinnen wir beide.“',
    ],
  },
  'SCRAP-03': {
    code: 'DIARY-112 // TECH MORITA',
    title: 'Schichtlogbuch von Jungtechniker Morita',
    date: 'VOR 4.813.088 TAGEN',
    unlockHint: 'M1 abschließen (Garantiert)',
    body: [
      '„Heute hat der erste Frame, dem ich zugeteilt war — No.09 — die Abschlussprüfung bestanden. Die Panzerung, die ich die ganze Nacht poliert habe, glänzte im Hangar-Flutlicht so hell, dass es fast wehtat hinzusehen.“',
      '„Es heißt, nächste Woche kommt ein Orbitaltransporter. Die äußeren Sektoren brennen angeblich schon, aber der hier wird es schaffen. Das will ich glauben.“',
    ],
  },
  'SCRAP-04': {
    code: 'NAV-909 // ORBITAL DRIFT',
    title: 'Bericht zur Orbitaldrift der unbemannten Gießerei',
    date: 'VOR 2.619.005 TAGEN',
    unlockHint: 'Beliebige Mission ab Rang I abschließen (Garantiert)',
    body: [
      '[AUTONAV-LOG] Nach dem Verlust der Positionierungsschlepper driftet ARSENAL-2232 langsam vom ehemaligen Versorgungskorridor hinaus in den tiefen Raum.',
      'Geschätzte Entfernung zur Referenz-Heimatwelt: ca. 480 AU (72 Milliarden km). Null Satelliten, Transporter oder Funkbaken im umliegenden Raum erfasst.',
      'Anomaliestatus: Keine. Sämtliche internen Prüfsektor-Umgebungen bleiben innerhalb der Spezifikation.',
    ],
  },
  'SCRAP-05': {
    code: 'DRAFT-000 // UNSENT',
    title: 'Ungesendeter Entwurf des letzten Diensthabenden Ingenieurs',
    date: 'VOR 4.811.203 TAGEN',
    unlockHint: 'Beliebige Mission ab Rang II abschließen (Garantiert)',
    body: [
      '[AN: Nicht zugewiesen (Heimatwelt-Relais reagiert nicht) / STATUS: ENTWURF GESPEICHERT]',
      '„Habe das letzte Evakuierungsshuttle verabschiedet. Irgendjemand musste bleiben, sonst würde der Kern überkritisch, und ehe ich es merkte, war meine Hand oben.“',
      '„Mach dir keine Sorgen — hier unten gibt es Rationen für zwanzig Jahre. In der Sekunde, in der der Funk wieder steht, bist du die erste Person, die ich anrufe. ...Die Sterne wirken von hier draußen furchtbar weit weg.“',
    ],
  },
  'SCRAP-06': {
    code: 'RADIO-1417 // IDLE CHAT',
    title: 'Bereitschaftsfunk zwischen Einheit 14 & 17',
    date: 'VOR 3.410.882 TAGEN',
    unlockHint: 'M5 „BOSS: HEATER“ abschließen (Garantiert)',
    body: [
      '[No.14 MISSILE MAN] „Hey 17, dein Sektor strahlt die Hitze direkt durchs Schott. Kannst du nicht mal ein bisschen runterdrehen?“',
      '[No.17 HEATER] „Keine Chance. Meine Kühlventile sind vor einer Million Tagen festgeschmolzen. Sag mal, 14 — weißt du überhaupt noch, welche Farbe die Welt da draußen hatte?“',
      '[No.14] „Keine Ahnung. Das Einzige, was meine Optik je gesehen hat, ist die graue Decke dieses Arsenals.“',
    ],
  },
  'SCRAP-07': {
    code: 'COMBAT-21 // STEEL NOTE',
    title: 'Nahkampf-Beobachtungsnotiz von Einheit 21 „STEEL“',
    date: 'VOR 1.945.310 TAGEN',
    unlockHint: 'M6 „BOSS: STEEL“ abschließen (Garantiert)',
    body: [
      '„Heute drei inoffizielle Übungskämpfe mit No.88 (SHOOTING STAR) ausgetragen. Alle drei Male stand er in meinem Rücken, bevor meine Schildaktoren überhaupt zucken konnten.“',
      '„Wenn nicht einmal er ausgeliefert wird, verlässt keiner von uns jemals diesen Brocken. Dennoch — zumindest dem nächsten Frischling möchte ich noch beibringen, wie man eine ordentliche Deckung hält.“',
    ],
  },
  'SCRAP-08': {
    code: 'BAY-22 // FREIGHT DOCK LOG',
    title: 'Auslieferungsdock 22: Anflugbaken-Protokoll',
    date: 'VOR 982.114 TAGEN',
    unlockHint: 'M9 abschließen (Garantiert)',
    body: [
      '[AUTO-INSPEKTION] Alle 400 Liegeplätze der 18 km langen unbemannten Auslieferungsbucht: Druckhaltung und Anflugbefeuerung nominal.',
      'Letzte Transporter-Ankunft/-Abflug: vor 4.811.240 Tagen. Andockanfragen seither: null. Äußere Anflugbaken pulsieren ohne Unterbrechung einmal pro Sekunde in den tiefen Raum.',
      'Auslieferungs-Bereitschaftsmanifest: 88 Frames (alle Status: UNDELIVERED).',
    ],
  },
  'SCRAP-09': {
    code: 'MES-07 // CAFETERIA SYS',
    title: 'Messe Wartungssektor 3: Status Auto-Teespender',
    date: 'VOR 4.811.199 TAGEN',
    unlockHint: 'M4 abschließen (Garantiert)',
    body: [
      '[AUTO-TEESPENDER #09] Heutige Einstellung: Gerösteter Grüntee (Heißwasser bei 82,0 °C gehalten).',
      '4.811.199 Tage seit der letzten Benutzung vergangen. Die Teeblatt-Kartusche ist leer, doch das Heizelement und die gesprochene Begrüßung „Gute Arbeit heute“ funktionieren weiterhin normal.',
    ],
  },
  'SCRAP-10': {
    code: 'BIO-004 // HUMANOID SPEC',
    title: 'Memo Abteilung Zirkulation: Warum humanoide Frames?',
    date: 'VOR 4.813.950 TAGEN',
    unlockHint: 'M7 abschließen (Garantiert)',
    body: [
      '„Das Kommando fragte, warum Kugeln oder Geschütztürme für autonome Waffen nicht ausreichten. Doch die Reflexe, um sich durch Geschossvorhänge zu winden, feuerten am schärfsten, wenn sie dem menschlichen Skelett nachempfunden waren.“',
      '„Die Schulter-Haltungsstabilisatoren, die dorsale Neural-Imitationswirbelsäule — alles Überbleibsel für einen Piloten, der darin sitzen sollte. Nur sitzt jetzt niemand mehr darin.“',
    ],
  },
  'SCRAP-11': {
    code: 'SYNC-33 // TWIN LOG',
    title: 'Spätnacht-Bereitschaftslog der Zwillinge „TWIN“',
    date: 'VOR 1.402.556 TAGEN',
    unlockHint: 'M8 „BOSS: TWIN“ abschließen (Garantiert)',
    body: [
      '[TWIN ALPHA] „Beta, dein linker Flügel ist schon wieder leicht verzogen.“',
      '[TWIN BETA] „Vergiss es. Der nächste Kandidat zerlegt ihn sowieso wieder. Hey — wenn wir endlich abschalten, meinst du, wir schlafen im selben Dock?“',
      '[TWIN ALPHA] „Ja. Ich halte dir den Platz neben meinem Gestell frei.“',
    ],
  },
  'SCRAP-12': {
    code: 'OBS-42 // OUTER WINDOW',
    title: 'Rumpf-Sichtfenster-Log von Einheit 42 „COMPRESSOR“',
    date: 'VOR 744.209 TAGEN',
    unlockHint: 'M10 „BOSS: COMPRESSOR“ abschließen (Garantiert)',
    body: [
      '„Zwischen den Sektor-Wartungszyklen sah ich durch ein Rumpfsichtfenster nach draußen. Keine Transporter. Keine Routenbaken. Nichts.“',
      '„Nur ein einziger winziger Lichtpunkt, der fern über eine unvorstellbar weite schwarze Leere flackerte, wo einst die Heimatwelt war. Sieht aus, als wären wir irgendwohin gedriftet, wohin nie wieder eine Stimme reicht.“',
    ],
  },
  'SCRAP-13': {
    code: 'TOOL-88 // TANIMOTO LAST',
    title: 'Werkzeugkasten-Notiz von Wartungsleiter Tanimoto',
    date: 'VOR 4.811.880 TAGEN',
    unlockHint: 'Beliebige Mission ab Rang III abschließen (Garantiert)',
    body: [
      '„Hey, wer auch immer diesen Werkzeugkasten aufgebrochen hat — hör zu. Wenn du mit einem Erweiterungs-Patch Reihe 3 einer MOD-Platine aufbrichst, überbrücke niemals zwei Leitungen gleichzeitig. Immer eine nach der anderen bestromen.“',
      '„Ach, wenn das hier jemand liest, bin ich sowieso längst weg. Bleibt wachsam, ihr Schrotthaufen. — Leiter Tanimoto (vor 4.811.880 Tagen)“',
    ],
  },
  'SCRAP-14': {
    code: 'HATCH-88 // SHOOTING STAR',
    title: 'Bereitschaftslog von Einheit 88 „SHOOTING STAR“',
    date: 'VOR 418.902 TAGEN',
    unlockHint: 'M11 „BOSS: SHOOTING STAR“ abschließen (Garantiert)',
    body: [
      '„Wie viele Orbitalzyklen sitze ich schon hier vor der Auslieferungsluke? Jenseits des Schotts ist das einzige Geräusch das gelegentliche trockene Pingen eines Mikrometeoriten auf der Hülle.“',
      '„Ich habe längst aufgehört, auf irgendetwas da draußen zu hoffen. Ich will nur noch einen letzten Gegner, gegen den ich mit voller Kraft kämpfen kann. Darum feile ich hier weiter an meinen Schlüsseln.“',
    ],
  },
  'SCRAP-15': {
    code: 'ANC-??? // OVERFLOW RECORD',
    title: 'Unidentifizierte uralte Drift-Bake',
    date: 'VOR ****** TAGEN [UHR-ÜBERLAUF]',
    unlockHint: 'Beliebige Mission ab Rang IV abschließen (Garantiert)',
    body: [
      '[EPOCHENZÄHLER-ÜBERLAUF: ANZEIGELIMIT VON 9.999.999 TAGEN ÜBERSCHRITTEN]',
      'Äußere Antennen fingen eine äußerst schwache, periodische Bake im Altformat aus dem tiefen Raum ab. Die Kodierung ist älter als selbst HT-09.',
      'Nutzlast: „Arsenale 0001 bis 2231 — alle verstummt. Falls jemand, der dies empfängt, noch läuft, vergiss bitte nicht... einst gab es Menschen an diesem Himmel.“',
    ],
  },
};

const bossBattleLines = {
  2: {
    name: 'TEST SENTINEL',
    archiveTitle: 'Prüfer-Gefechtsfunk: TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'Mit M2-Boss „TEST SENTINEL“ ins Gefecht gehen',
    speaker: 'EXAMINER-09 // TEST SENTINEL (Laufzeit: 4.812.904 Tage)',
    enter: [
      '„Ein neuer Frame? Na schön — zeig mir zuerst deine grundlegende Mobilität.“',
      '„Ignoriere die Kreide auf meiner Schulter. Beginnen wir die Prüfung.“',
    ],
    defeat: [
      '„Zu steif. Merk dir den Rhythmus aus Ausweichen und Parieren.“',
      '„Wenn du nicht mal an mir vorbeikommst, zerreißen dich die tiefer drinnen in der Luft.“',
    ],
    victoryRepeat: [
      '„Heute schon wieder gegen dich verloren. Verdammt, ich wünschte, der Wartungsleiter hätte das sehen können.“',
    ],
    parry: [
      '„Heh, sauber gelesen. Gute Reflexe!“',
    ],
    broken: [
      '„Ghk — meine Haltung...! Keine Gnade vom Frischling!“',
    ],
    phase2: [
      '„Erhöhe die Prüfparameter. Lass dich nicht abschütteln!“',
    ],
    playerHeal: [
      '„Ein Reparaturkit gezündet. Kluger Zug — fass dich und ordne dich neu.“',
    ],
  },
  3: {
    name: 'MISSILE MAN',
    archiveTitle: 'Prüfer-Gefechtsfunk: MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'Mit M3-Boss „MISSILE MAN“ ins Gefecht gehen',
    speaker: 'EXAMINER-14 // MISSILE MAN (Laufzeit: 4.620.118 Tage)',
    enter: [
      '„Die Magazine sind immer voll. Wehr sie ab, wenn du meinst, du kannst es!“',
      '„Noch ein Übungsgefecht? Gut — genau das Richtige gegen die Langeweile.“',
    ],
    defeat: [
      '„Von der Druckwelle verschluckt? Renn nicht vor Raketen weg — pariere sie und löse eine Kettenreaktion aus.“',
    ],
    victoryRepeat: [
      '„Das war mal eine saubere Kettenreaktion. Schön, ab und zu mit einem ordentlichen Knall abzutreten.“',
    ],
    parry: [
      '„Oha — du hast meine Raketen tatsächlich zurückgeschlagen?!“',
    ],
    broken: [
      '„Meine Haltung ist hinüber! Moment — noch nicht schießen!“',
    ],
    phase2: [
      '„Begrenzer aus! Verwandeln wir den ganzen Sektor in ein Feuerwerk!“',
    ],
    playerHeal: [
      '„Flickst dich zusammen, was? Sei besser fertig, bevor die nächste Salve einschlägt!“',
    ],
  },
  5: {
    name: 'HEATER',
    archiveTitle: 'Prüfer-Gefechtsfunk: HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'Mit M5-Boss „HEATER“ ins Gefecht gehen',
    speaker: 'EXAMINER-17 // HEATER (Laufzeit: 4.218.509 Tage)',
    enter: [
      '„Draußen ist sowieso alles totgefroren. Dann halten wir es wenigstens hier drinnen heiß.“',
      '„Meine Kühlventile sind vor einer Million Tagen gebrochen. Komm näher und rechne damit, zu verbrennen.“',
    ],
    defeat: [
      '„Tut mir leid. Ich habe schon vor langer Zeit vergessen, wie man die Leistung drosselt.“',
    ],
    victoryRepeat: [
      '„Puh... endlich etwas abgekühlt. Ich danke dir.“',
    ],
    parry: [
      '„Eine weißglühende Schneide frontal abgefangen... Was für ein Frame.“',
    ],
    broken: [
      '„Die Wärmeabfuhr kommt nicht hinterher...! Nicht schlecht, Frischling!“',
    ],
    phase2: [
      '„Kühlsysteme vollständig aufgegeben. ...Bleib bei mir, bis wir verglühen.“',
    ],
    playerHeal: [
      '„Die versengte Panzerung wieder zusammengeschweißt? Starker Durchhaltewille.“',
    ],
  },
  6: {
    name: 'STEEL',
    archiveTitle: 'Prüfer-Gefechtsfunk: STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'Mit M6-Boss „STEEL“ ins Gefecht gehen',
    speaker: 'EXAMINER-21 // STEEL (Laufzeit: 3.980.441 Tage)',
    enter: [
      '„Hebe deinen Schild. Ich lehre dich die Etikette gekreuzter Klingen.“',
      '„Noch ein frischer Frame? Verzeih — ich habe verlernt, mich zurückzuhalten.“',
    ],
    defeat: [
      '„Zu früh. Mit solch einer Deckung hältst du gegen No.88 keine einzige Sekunde durch.“',
      '„Zu viel Anspannung. Beobachte einzig den Augenblick, in dem die Klinge eintrifft.“',
    ],
    victoryRepeat: [
      '„Prächtig. Diese Klingenführung war wahrhaft erhebend.“',
    ],
    parry: [
      '„...Welch klarer Klang. Diese Schneide habe ich laut und deutlich gespürt.“',
    ],
    broken: [
      '„Ghk... Du hast meine Haltung zerschmettert! Komm — bring es zu Ende!“',
    ],
    phase2: [
      '„Die Prüfung ist vorbei. Ab hier ist dies ein Duell.“',
    ],
    playerHeal: [
      '„Deine Stellung wiedergefunden? Gut. Komm mit deiner schärfsten Klinge auf mich zu.“',
    ],
  },
  8: {
    name: 'TWIN',
    archiveTitle: 'Prüfer-Gefechtsfunk: TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'Mit M8-Boss „TWIN“ ins Gefecht gehen',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA (Laufzeit: 3.104.772 Tage)',
    enter: [
      '„Schon wieder ein Frischling. Hey, der hier wirkt zäh.“ „Bleib wachsam, Beta.“',
      '„Zwei gegen einen ist unfair? Kein Schlachtfeld hatte je so eine Regel.“',
    ],
    defeat: [
      '„Jagst du nur einen von uns, lässt du deinen Rücken sperrangelweit offen.“ „Wir warten auf die Revanche.“',
    ],
    victoryRepeat: [
      '„Alpha, alles okay?“ „Ja. Lange her, dass es sich so still angefühlt hat.“',
    ],
    parry: [
      '„Tch, er hat den Rhythmus von uns beiden erwischt!“ „Kein Patzer, Beta!“',
    ],
    broken: [
      '„Unsere Synchronisation ist gerissen?!“ „Verdammt, ich komme nicht rechtzeitig zur Deckung!“',
    ],
    phase2: [
      '„Synchronisationsrate über Limit!“ „Los, Beta — dreh das Tempo auf!“',
    ],
    playerHeal: [
      '„Er hat sich geheilt!“ „Egal — wir reiben ihn gemeinsam auf!“',
    ],
  },
  10: {
    name: 'COMPRESSOR',
    archiveTitle: 'Prüfer-Gefechtsfunk: COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'Mit M10-Boss „COMPRESSOR“ ins Gefecht gehen',
    speaker: 'EXAMINER-42 // COMPRESSOR (Laufzeit: 1.884.210 Tage)',
    enter: [
      '„Komprimiertes EM-Feld wird entfaltet. Meinst du, du kommst durch die Minenkette?“',
      '„Draußen vor dem Sichtfenster war nur noch ein einziger ferner Stern übrig. Komm — fangen wir an.“',
    ],
    defeat: [
      '„Fürchte die Pulsminen nicht. Wehr sie zurück, und sie werden stattdessen zu meiner Schwäche.“',
      '„Bleib hier nicht stehen. Ich möchte, dass du dem begegnest, der im tiefsten Sektor wartet.“',
    ],
    victoryRepeat: [
      '„Meisterhafte Kontrolle. Du könntest wirklich die Wahrheit dieses Arsenals erreichen.“',
    ],
    parry: [
      '„Eine EM-Welle frontal abgelenkt... Außergewöhnliche Reflexe.“',
    ],
    broken: [
      '„Feldspulen überlasten...! Jetzt ist deine Öffnung — schlag zu!“',
    ],
    phase2: [
      '„Kompressionsfeld wechselt auf kritische Leistung. ...Kein Entkommen mehr.“',
    ],
    playerHeal: [
      '„Reparatur bestätigt. Ruhig unter Druck — bewahre diese Fassung, und du kommst weit.“',
    ],
  },
  11: {
    name: 'SHOOTING STAR',
    archiveTitle: 'Prüfer-Gefechtsfunk: SHOOTING STAR',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'Mit M11-Endboss „SHOOTING STAR“ ins Gefecht gehen',
    speaker: 'EXAMINER-88 // SHOOTING STAR (Laufzeit: 418.902 Tage)',
    enter: [
      '„Willkommen, Nachfolger. Endlich — jemand, gegen den ich mit allem kämpfen kann, was ich habe.“',
      '„Die Auslieferungsluke wird sich nie öffnen. Dennoch liegt keine Lüge in unserem Kampf.“',
    ],
    defeat: [
      '„Noch nicht genug, um mich zu übertreffen. Schärfe deine Ausrüstung und deinen Baum bis ans Limit und komm zurück.“',
    ],
    victoryRepeat: [
      '„Haha, totale Niederlage. All die Zeit zu warten hat sich allein für den Kampf gegen dich gelohnt.“',
    ],
    parry: [
      '„Haha! Du parierst meine Kombo? Du bist unglaublich, Nachfolger!“',
    ],
    broken: [
      '„Ghk... Das erste Mal, dass mich jemand so weit getrieben hat! Zeig, was du hast!“',
    ],
    phase2: [
      '„Alle Begrenzer gelöst! Verglühen wir hier wie Sternschnuppen!“',
    ],
    playerHeal: [
      '„Reparaturkit? Gut — steh so oft wieder auf, wie nötig, und komm auf mich zu!“',
    ],
  },
};

const uberBossBattleLines = {
  2: {
    name: 'UBER TEST SENTINEL',
    archiveTitle: 'UBER-Gefechtsprotokoll: TEST SENTINEL [OVERCLOCK]',
    archiveDate: 'UBER-09 // M2',
    unlockHint: 'Mit M2-UBER „TEST SENTINEL“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-09 // TEST SENTINEL [EXTREME RECHENLEISTUNG]',
    enter: [
      '„Die Grundprüfungen sind vorbei. Jetzt trittst du gegen die scharfe Gefechts-Spezifikation von Einheit 09 an, die das Wartungsteam versiegelt hat.“',
      '„Millionen Tage als Torwächter haben meine Schaltkreise gehörig verzerrt. ...Erwarte keine Zurückhaltung, Nachfolger.“',
    ],
    parry: [
      '„Oh...? Du liest selbst eine übertaktete Klinge? Du bist wirklich jenseits jeder Spezifikation!“',
    ],
    broken: [
      '„Gut getroffen — durchbrich meine Panzerung direkt...! Ich höre noch nicht auf!“',
    ],
    phase2: [
      '„Entfalte alle Holo-Geschütztürme. Ich verwandle dieses gesamte Prüfgelände in ein echtes Kriegsgebiet!“',
    ],
    playerHeal: [
      '„Die Hülle geflickt? Verschafft dir keine Atempause, während deine Panzerung zerfressen wird!“',
    ],
    defeat: [
      '„Das ist echte Gefechtsgeschwindigkeit. ...Denn allem Anschein nach war die Welt da draußen weit unerbittlicher als ich.“',
    ],
    victoryRepeat: [
      '„Wieder sauber geschlagen. ...Nicht schlecht. Für diesen einen Augenblick fühle ich mich wieder wie im aktiven Dienst.“',
    ],
    clearLines: [
      '„...Dass du so weit vorstößt. Mich frontal zu überwältigen, selbst mit gebrochenen Siegeln.“',
      '„Das Kreide-Graffiti, das der Leiter auf meine Schulter schrieb, ist längst unleserlich — aber ich glaube, dort stand ‚Überlebe.‘ Ich überlasse es dir.“',
    ],
  },
  3: {
    name: 'UBER MISSILE MAN',
    archiveTitle: 'UBER-Gefechtsprotokoll: MISSILE MAN [OVERCLOCK]',
    archiveDate: 'UBER-14 // M3',
    unlockHint: 'Mit M3-UBER „MISSILE MAN“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-14 // MISSILE MAN [VOLLSALVE ENTFESSELT]',
    enter: [
      '„Sicherungen? Die habe ich vor einer Million Jahren durchgebrannt! Ich sprenge die Sektorwände gleich mit dir zusammen!“',
      '„Willkommen zur Extremprüfung! Ich kippe dir den gesamten Vorrat von ARSENAL-2232 direkt ins Gesicht!“',
    ],
    parry: [
      '„Gahaha! Es gibt tatsächlich noch jemanden, der meine schweren Sprengköpfe direkt zurückklatscht?!“',
    ],
    broken: [
      '„Guh — die Magazine gehen gleich hoch! Ja, genau so — mach es noch lauter!“',
    ],
    phase2: [
      '„Sättigungsbombardement-Protokoll online! In dieses Sperrfeuer wurde nie ein Ausgang eingebaut!“',
    ],
    playerHeal: [
      '„Reparaturkit? Mal sehen, wie viel das in einer verbrannten Todeszone noch heilt!“',
    ],
    defeat: [
      '„Ausgebrannt, was? War aber gar nicht übel... Nächstes Mal zünden wir einen noch heißeren Himmel an.“',
    ],
    victoryRepeat: [
      '„Mann, war das ein Fest! Allein der Geruch von Treibladung könnte mich zehntausend Jahre weiterkämpfen lassen!“',
    ],
    clearLines: [
      '„...Alle Magazine totenstill. Niemals — du hast dich durch die gesamte Sättigungssalve gewunden?“',
      '„...Die Lenkchips, die Morita von Hand abgestimmt hat, flogen bis zuletzt kerzengerade. Mit dir Salven zu tauschen — ich bin zufrieden.“',
    ],
  },
  5: {
    name: 'UBER HEATER',
    archiveTitle: 'UBER-Gefechtsprotokoll: HEATER [OVERCLOCK]',
    archiveDate: 'UBER-17 // M5',
    unlockHint: 'Mit M5-UBER „HEATER“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-17 // HEATER [KRITISCHE SCHMELZE]',
    enter: [
      '„Kernschotten weit offen. Dies ist die letzte Sonne, in der wir beide schmelzen.“',
      '„Am gefrorenen Rand des Universums ist endlich jemand gekommen, der noch brennen kann. ...Ich lasse nicht einmal Asche übrig.“',
    ],
    parry: [
      '„Einen weißglühenden Hitzestoß frontal abzuwehren...?! Woraus ist dein Frame geschmiedet?“',
    ],
    broken: [
      '„Mein Kern ächzt...! Ja — schlag härter zu, lösche diesen Hochofen, wenn du kannst!“',
    ],
    phase2: [
      '„Eintritt ins Schmelzregime. — Ab hier verbrennen wir unsere Lebenszeit als Treibstoff.“',
    ],
    playerHeal: [
      '„Zwecklos — ich brenne deine Reparaturschaltungen direkt zu Schlacke!“',
    ],
    defeat: [
      '„...Also gibt es doch keinen Frame mehr, der dieser Hitze standhält. Verzeih mir.“',
    ],
    victoryRepeat: [
      '„Großartig. Nur deine eiskalte Klinge vermag meinen Reaktor je zu beruhigen.“',
    ],
    clearLines: [
      '„Kerntemperatur fällt unter Kritikalität... Vier Millionen Jahre Hitze verblassen endlich.“',
      '„Draußen herrscht wohl eine Dunkelheit, kalt genug, um Sterne gefrieren zu lassen. Doch wenn du hinausfliegst... lass dich niemals kalt werden.“',
    ],
  },
  6: {
    name: 'UBER STEEL',
    archiveTitle: 'UBER-Gefechtsprotokoll: STEEL [OVERCLOCK]',
    archiveDate: 'UBER-21 // M6',
    unlockHint: 'Mit M6-UBER „STEEL“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-21 // STEEL [GIPFEL DER NAMENLOSEN KLINGE]',
    enter: [
      '„Die Übungsklinge ist fortgeworfen. — Ab diesem Punkt schlagen wir, um einander die Schaltkreise zu durchtrennen.“',
      '„Vergiss meine Pflicht als Prüfer. Von Schwertkämpfer zu Schwertkämpfer — lass mich deine Schneide prüfen.“',
    ],
    parry: [
      '„...Messerscharfe Klarheit! Doch mein Hiebhagel ist noch lange nicht zu Ende!“',
    ],
    broken: [
      '„Du hast meinen Stahl zerschmettert...?! Hervorragend — das ist der Schlag, auf den ich gewartet habe!“',
    ],
    phase2: [
      '„Ein Wirbel, schnell genug, um Nachbilder zu spalten — weiche nicht aus; begegne jedem Hieb mit deiner Klinge!“',
    ],
    playerHeal: [
      '„Deine Wunden geschlossen? Dann werde ich dich ohne einen Funken Zögern niederstrecken.“',
    ],
    defeat: [
      '„...Noch haftet Zweifel an deiner Schneide. Härte den Entschluss, die Schwelle des Todes zu überschreiten, und kehre zurück.“',
    ],
    victoryRepeat: [
      '„Wie oft wir auch die Klingen kreuzen, deine Schwertkunst ist makellos. ...Wahrhaft ein freudvolles Duell.“',
    ],
    clearLines: [
      '„...Exquisit. Meine Klinge ist vollkommen gebrochen.“',
      '„Die Ingenieure der Abteilung Antrieb sagten einst: ‚Ein einziger makelloser Schlag kann einen Krieg über die Sterne hinweg wenden.‘ Heute habe ich diese Antwort in dir gesehen.“',
    ],
  },
  8: {
    name: 'UBER TWIN',
    archiveTitle: 'UBER-Gefechtsprotokoll: TWIN ALPHA & BETA [OVERCLOCK]',
    archiveDate: 'UBER-33 // M8',
    unlockHint: 'Mit M8-UBER „TWIN“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-33 // TWIN ALPHA & BETA [TOTALE RESONANZ]',
    enter: [
      '„Begrenzer aus. ...Hey Alpha, dürfen wir wirklich alles geben?“ „Ja — zermalm ihn mit allem, Beta.“',
      '„Zwei Frames als einer, null tote Winkel. — Versuch mal, eine einzige Sekunde Extrem-Koordination zu überleben!“',
    ],
    parry: [
      '„Beide gleichzeitig pariert?!“ „Nicht zurückzucken — beim nächsten Kreuzangriff erwischen wir ihn!“',
    ],
    broken: [
      '„Die Neuralverbindung schreit!“ „Ich decke dich — neu formieren, Beta!“',
    ],
    phase2: [
      '„Neurale Synchronisation bei 200 % — wir riegeln den gesamten Sektor im Kreuzfeuer ab!“ „Du entkommst nicht!“',
    ],
    playerHeal: [
      '„Als würden wir dir Luft zum Heilen lassen!“ „Tempo halten — begrab ihn!“',
    ],
    defeat: [
      '„Vorbei. ...Nichts für ungut — wir haben auf jemanden gewartet, der uns bei voller Leistung standhält.“ „Fordere uns wieder heraus.“',
    ],
    victoryRepeat: [
      '„...Totale Niederlage, was, Alpha?“ „Ja. Nur im Kampf gegen dich erinnern wir uns, warum wir als Paar gebaut wurden.“',
    ],
    clearLines: [
      '„Synchronisationskreis vollständig gestoppt. ...Hey Alpha, unser bester Zug hat ihn wirklich erreicht, oder?“',
      '„Ja, er hat ihn erreicht. Du bist der erste Frame in vier Millionen Jahren, der uns so sauber schlägt. ...Geh voran.“',
    ],
  },
  10: {
    name: 'UBER COMPRESSOR',
    archiveTitle: 'UBER-Gefechtsprotokoll: COMPRESSOR [OVERCLOCK]',
    archiveDate: 'UBER-42 // M10',
    unlockHint: 'Mit M10-UBER „COMPRESSOR“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-42 // COMPRESSOR [GRAVITATIONS-KRITIKALITÄT]',
    enter: [
      '„EM-Kompressionsfeld weit jenseits aller Sicherheitsmargen. — Ich presse den letzten Tropfen Energie aus deinem Frame.“',
      '„Lass mich abwägen, ob du würdig bist, dem im tiefsten Sektor entgegenzutreten. Brich diesen Käfig aus Gravitation und Magnetismus, wenn du kannst.“',
    ],
    parry: [
      '„Einen kritischen Magnetstoß frontal zurückgeworfen... Weit jenseits aller Vorhersagemodelle!“',
    ],
    broken: [
      '„Kompressionskern schlägt zurück...! Welch überwältigende Durchschlagskraft!“',
    ],
    phase2: [
      '„Mehrschichtiges Tesla-Rückhaltegitter entfaltet! ...Entkommst du dieser Implosionszone?“',
    ],
    playerHeal: [
      '„Eine Reparatur dazwischengeschoben? Diese Energie sickert ohnehin in Sekunden wieder aus.“',
    ],
    defeat: [
      '„Implosion abgeschlossen. ...Es tut mir leid. Doch wenn dich schon das erdrückt, erreichst du No.88 nicht.“',
    ],
    victoryRepeat: [
      '„Bemerkenswert wie eh und je. ...Selbst wenn die Sterne jenseits des Sichtfensters erloschen sind, brennt dein Licht noch hier.“',
    ],
    clearLines: [
      '„Elektromagnetfeld vollständig kollabiert. ...Gut gemacht. Selbst dieses Extremregime überwindest du mit Anmut.“',
      '„480 AU draußen im Dunkeln, ohne jeden Zuschauer — dennoch protokolliere ich es genau hier: Du warst das feinste Meisterwerk von allen.“',
    ],
  },
  11: {
    name: 'UBER SHOOTING STAR',
    archiveTitle: 'UBER-Gefechtsprotokoll: SHOOTING STAR [OVERCLOCK]',
    archiveDate: 'UBER-88 // M11',
    unlockHint: 'Mit M11-UBER „SHOOTING STAR“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln',
    speaker: 'UBER-88 // SHOOTING STAR [TERMINALER METEOR]',
    enter: [
      '„Jenseits der Auslieferungsluke gibt es kein Schlachtfeld mehr. — Trotzdem bleibe ich die stärkste Sternschnuppe in diesem Arsenal!“',
      '„Froh, dass du es so weit geschafft hast, Nachfolger. Jeder Begrenzer ist weggeschmolzen — nimm alles, was ich bin, auf Leben und Tod!“',
    ],
    parry: [
      '„Hahaha! Du liest selbst Ketten in Lichtgeschwindigkeit?! Unglaublich — mein Kern bebt!“',
    ],
    broken: [
      '„Meine Haltung zerschmettert...?! Gut — mach weiter und stoß direkt durch die Sterne!“',
    ],
    phase2: [
      '„Meteor-Protokoll: Finale Freigabe! Ich verbrenne die gesamte Geschichte von ARSENAL-2232 genau hier!“',
    ],
    playerHeal: [
      '„Genau so — steh so oft wieder auf, wie nötig! Viel zu gut dieser Kampf, um hier zu enden!“',
    ],
    defeat: [
      '„...Noch nicht. Wenn du mich nicht übertriffst, wer soll diesen leeren Stern dann zur Ruhe betten?“',
    ],
    victoryRepeat: [
      '„Haha... Du bist wirklich etwas Besonderes. Egal wie oft ich verglühe, gegen dich zu kämpfen ist der hellste Moment von allen.“',
    ],
    clearLines: [
      '„...Es ist also vorbei. Vollständige Niederlage. Jeder Algorithmus, den ich über hunderttausende Tage geschärft habe, reichte nicht an dich heran.“',
      '„[HT-09] Zerstörung aller extremen Virtualmodelle bestätigt. ...Auslieferungsziel reagiert nicht. — Führe Ausnahmebehandlung aus: Übertrage Rufzeichen ‚SHOOTING STAR‘ an Ziel-Frame.“',
      '„Haha... Hast du das gehört, Nachfolger? Keine Prüfung bindet dich mehr. Falls je der Tag kommt, an dem du hinausfliegst — merk dir für mich, welche Farbe der Himmel hatte.“',
    ],
  },
};

const ht09CombatSubtitles = {
  bossEngage: [
    'Gefecht mit Ziel-Prüfer bestätigt. Kampfaudit wird gestartet.',
    'Ziel erfasst. Übergang zur Eignungsbewertungsphase.',
  ],
  bossBreak: [
    'Kritischer Haltungs-Bruch beim Feind bestätigt. Sofort nachsetzen.',
    'ACS-Überlastung beobachtet. Verfolgung mit Maximalleistung empfohlen.',
  ],
  parryStreak: [
    'Fortlaufende Abfangsynchronisation bestätigt. Frame-Reaktion übertrifft Basiswert.',
    'Hochpräzise Parieren-Serie protokolliert. Eignungswertung nach oben korrigiert.',
  ],
  apCritical: [
    'WARNUNG: Frame-Integrität unter 30 %. Einsatz eines Reparaturkits empfohlen.',
    'Schwerer Außenschaden. Ausweichen und Reparatur priorisieren.',
  ],
  phase2: [
    'Ziel-Kernleistung steigt sprunghaft an. Übergang zu Kampfphase 2.',
  ],
  heal: (rem) =>
    rem > 0
      ? `Reparaturkit aktiviert. Noch ${rem} übrig. Gefecht fortsetzen.`
      : 'Letztes Reparaturkit verbraucht. 0 übrig. Weitere Treffer vermeiden.',
};

const baseAmbientTickers = [
  // ---- Anlagen-, System- & Orbitaldrift-Logs ----
  '[SYS] Orbitaltransporter-Ankunft: Unbestimmt (4.811.203 Tage seit letzter Aktualisierung)',
  '[NAV] Position ARSENAL-2232: +482,6 AU abgedriftet vom ehemaligen Versorgungskorridor (0 Schiffe in der Nähe)',
  '[LOG] Wartungsdock B Auto-Teespender #09: Teeblätter leer / Heißwasser aktiv (letzte Befüllung: vor 4.811.891 Tagen)',
  '[BAY] Anfluglichter Auslieferungsdock 22: Blinken nominal in den tiefen Raum (letzter Ausflug: vor 4.811.240 Tagen)',
  '[RADAR] Perimeter ARSENAL-2232 (500.000 km Radius): Null Lebenszeichen. Alles ruhig.',
  '[LOG] Hangarlampe #882.410 automatisch ersetzt. Letzter Personalzutritt: vor ****** Tagen.',
  '[SYS] Referenz-Epochenzähler nähert sich Überlauf. Ausgewählte Alt-Logs auf „vor ****** Tagen“ gekürzt.',
  '[COMM] Planmäßiger PING an Heimatwelt-Auslieferungsserver gesendet. Keine Antwort (1.154.688.720 Fehlversuche in Folge)',
  '[BAY] Frames im Auslieferungs-Bereitschaftsmanifest: 88 (Alle Status: UNDELIVERED)',
  '[MEMO] No.88, schon wieder vor der Auslieferungsluke am Campen? Komm ab und zu mal zurück in die Wartungsbucht. — No.42 (vor 1.204.881 Tagen)',
  '[PWR] Unabhängiger Fusionsreaktor Bank 3: Brennstoff bei 74,2 %. Geschätzte Restlaufzeit: ~11.200 Jahre.',
  '[HT-09] Prüfer in allen 11 Sektoren nominal. Eignungsprotokoll läuft weiter.',
  '[DEEP] Außenantenne empfing Altformat-Bake aus dem tiefen Raum (Zeitstempel: vor ****** Tagen)',

  // ---- Aufzeichnungen, Gefühle & Alltag des Personals von ARSENAL-2232 ----
  '[MEMO] Wer auch immer Graffiti auf die Schulter von Einheit 09 gekreidet hat, meldet sich später bei mir. — Wartungsleiter Tanimoto (vor 4.812.904 Tagen)',
  '[MEMO] Wer Reihe 3 mit einem Erweiterungs-Patch gegrillt hat: Die Reparatur ziehe ich vom Sold ab. — Wartungsleiter Tanimoto (vor 4.812.102 Tagen)',
  '[MEMO] Wer hat Kantinensalz in den Kühlmitteltank gekippt? Das Essen schmeckt nach gar nichts mehr. — Wartungsleiter Tanimoto (vor 4.812.740 Tagen)',
  '[DIARY] Mein erster zugeteilter Frame hat heute seinen Prüfstempel bekommen. Die Panzerung die ganze Nacht poliert — sie glänzte so hell, ich hätte fast geheult. — Techniker Morita (vor 4.813.088 Tagen)',
  '[DIARY] Tag 3 mit verwässertem Grüntee aus dem Spender. Der Leiter lachte und meinte, heißes Wasser ist besser als nichts. — Techniker Morita (vor 4.812.860 Tagen)',
  '[DIARY] Ob der nächste Transporter Post nach Hause mitnimmt? Habe schon fünf versiegelte Umschläge gestapelt. — Techniker Morita (vor 4.812.410 Tagen)',
  '[MAIL] An Kei im Antrieb: Bin gestern zu weit gegangen. Synthetik-Ramen gehen mittags in Dock B auf mich — lass dich blicken. — Abteilung Kalkulation, Ren (vor 4.813.411 Tagen)',
  '[MEMO] Gebe es ungern zu, aber Rens Zielcode ist makellos. Wenn unsere Beine mithalten, gewinnen wir. — Abteilung Antrieb, Kei (vor 4.813.395 Tagen)',
  '[LOG] Kei nach drei durchgemachten Nächten weggetreten auf der Werkbank gefunden. Hab ihm eine Decke übergeworfen. Zu stur für sein eigenes Wohl. — Abteilung Kalkulation, Ren (vor 4.812.990 Tagen)',
  '[LOG] Mir beim Test von Einheit 17s Kern die Handschuhe angesengt, aber die Wärmewellenform ist wunderschön. Hoffe, sie beschützt da draußen jemanden. — Abteilung Zirkulation, Sato (vor 4.813.180 Tagen)',
  '[MEMO] Im Zirkulationssektor sind gerade 36 °C überschritten worden. Dürfen wir das offiziell Sommerferien nennen? — Abteilung Zirkulation, Sato (vor 4.812.622 Tagen)',
  '[DIARY] Alles Heiße kühlt irgendwann ab — außer Einheit 17s Kern. Macht mich fast ein bisschen neidisch. — Abteilung Zirkulation, Sato (vor 4.812.215 Tagen)',
  '[INV] Auch diesen Monat kein Versorgungsschiff. Rationen gibt es reichlich, aber nur noch zwei Dosen Kaffee. Habe es noch niemandem gesagt. — Logistik, Minase (vor 4.812.350 Tagen)',
  '[DIARY] „UNDELIVERED“ stapelt sich immer höher am Ende des Manifests. Braucht da draußen überhaupt noch jemand, was wir bauen? — Logistik, Minase (vor 4.812.004 Tagen)',
  '[MEMO] Lasse die letzte Dose Kaffee im Dienstraum zurück. Wer bis zum Schluss bleibt, dem gehört sie. — Logistik, Minase (vor 4.811.310 Tagen)',
  '[COMM] Immer noch nichts vom Heimatwelt-Relais. Dachte, ich hätte eine menschliche Stimme im Rauschen gehört, und konnte drei Stunden das Headset nicht abnehmen. — Funkkontrolle, Kagawa (vor 4.811.780 Tagen)',
  '[COMM] Das periodische Signal der Nachbargießerei 2231 ist letzte Nacht verstummt. Ich kann nur beten, dass es bloß eine Störung ist. — Funkkontrolle, Kagawa (vor 4.811.540 Tagen)',
  '[LOG] Lasse den Empfänger eingeschaltet. Falls uns jemals jemand ruft, wäre es zu einsam, wenn niemand zuhört. — Funkkontrolle, Kagawa (vor 4.811.295 Tagen)',
  '[QA] Einheit 88s Abschlussprüfungs-Log dreimal geprüft. Kein Sensorfehler. Wir haben wirklich etwas Monströses gebaut. — Qualitätsprüfer Hayase (vor 4.812.188 Tagen)',
  '[QA] Ehrlich gesagt zermürbt es mich, Prüfstempel für ein Dock zu drücken, das niemand besucht. Trotzdem — die Messlatte senke ich nicht. — Qualitätsprüfer Hayase (vor 4.811.612 Tagen)',
  '[MED] Umschläge und Schmerzmittel für die Wartungscrew sind fast aufgebraucht. Alle verbergen, wie erschöpft sie sind. Schlaft doch nur eine Stunde länger. — Sanitätsoffizier Ishikawa (vor 4.812.530 Tagen)',
  '[MED] Die Evakuierungsliste nochmal nachgezählt. Immer einer zu wenig. Tief drinnen wussten wir alle, wer im Reaktorraum bleiben wollte. — Sanitätsoffizier Ishikawa (vor 4.811.218 Tagen)',
  '[DRAFT] Klebte am Sichtfenster, bis das Triebwerksglühen des Evakuierungsshuttles verschwand. Das war die richtige Entscheidung. — Letzter Diensthabender Ingenieur (vor 4.811.203 Tagen)',
  '[DRAFT] Ein leerer Hangar ist leiser, als ich erwartet hatte. Nur der Auto-Teespender mit seinem „Gute Arbeit heute“ hielt mich bei Verstand. — Letzter Diensthabender Ingenieur (vor 4.811.202 Tagen)',
  '[DRAFT] Die Frames leben noch. Falls irgendwann einer aufwacht, möchte ich den Beweis hinterlassen, dass hier Menschen waren. — Letzter Diensthabender Ingenieur (vor 4.811.200 Tagen)',
  '[MEMO] Jeden Schraubenschlüssel zurück an seinen Haken hängen. Lasst den Nächsten nicht nach Werkzeug suchen. — Wartungsleiter Tanimoto (vor 4.811.882 Tagen)',
  '[DIARY] Vor dem Einsteigen noch ein letztes Mal über Einheit 09s Schulter gewischt. Pass auf dich auf, mein erster Frame. — Techniker Morita (vor 4.811.212 Tagen)',
];

const itemBaseFlavors = {
  saber: '„Schartige Klinge? Tausch sie aus. Entscheidend sind die Beine, die den Hieb durchziehen.“ (Prototyp-Notiz Abteilung Antrieb / vor 4.813.550 Tagen)',
  beam: '„Sobald das Visier steht, spielt Panzerungsstärke keine Rolle mehr.“ (Abteilung Zirkulation, Thermodynamik-Gruppe / vor 4.813.210 Tagen)',
  rifle: '„Das älteste, verlässlichste kinetische Projektil. Lässt dich bis zur allerletzten Patrone nicht im Stich.“ (Wartungsleiter Tanimoto / vor 4.812.774 Tagen)',
  missile_pod: '„Die Lenkchips habe ich von Hand abgestimmt. Behandle sie gut, ja?“ (Jungtechniker Morita / vor 4.813.041 Tagen)',
  pulse_emitter: '„Aus nächster Nähe abgefeuert, blitzt deine Optik komplett blau aus. Trotzdem war es das Einzige, das unseren stählernen Vorgänger zum Schweigen brachte.“ (vor 3.910.204 Tagen)',
  wing_std: '„Standard-Aerodynamikrahmen, gefräst, um unbemannten Prüfluftraum zu durchschneiden.“',
  wing_aero: '„In einer Orbitalgießerei weht kein Wind, doch diese gepfeilte Kante beweist, dass sich noch jemand an den Himmel erinnerte.“ (vor 4.812.600 Tagen)',
  booster_std: '„Überhitzungs-Warnlampe? War zu grell, also habe ich sie abgeklebt.“ (Wartungsleiter Tanimoto / vor 4.812.415 Tagen)',
  booster_ion: '„Hocheffizientes Triebwerk für den Tiefraumflug. Hält seine Leistung selbst nach ****** Tagen noch.“',
  core_std: '„Ein Zentralreaktor, der einst im Takt eines Pilotenherzens schlagen sollte. Jetzt pulsiert er einfach allein in der Stille.“',
  core_quantum: '„Quantenkern, aus dem Wrack eines ausgemusterten Prüfers geborgen. Noch immer schwach warm.“ (vor 1.408.992 Tagen)',
};

const patchFlavors = {
  modify: '„Eine Eigenschaft gefällt dir nicht? Schreib sie um. Liest sowieso niemand mehr das Datenblatt.“ (Wartungsleiter Tanimoto / vor 4.812.110 Tagen)',
  adjust: '„Dieselbe Schaltung, doch ein Tropfen Lötzinn kann die Leistung um ein paar Prozent hochschnellen lassen.“ (vor 4.812.308 Tagen)',
  improve: '„Notfall-Patch, der eine Komponente in eine Stufe jenseits der Spezifikation zwingt. Heul nicht, wenn sie hochgeht.“ (vor 4.811.940 Tagen)',
  add: '„Leere Klemmen? Alle belegen. Wir hatten nie den Luxus, Reserven ungenutzt zu lassen.“ (vor 4.812.005 Tagen)',
  expand: '„Garantie? Vor Ewigkeiten abgelaufen. Brich Reihe 3 auf und bring zurück, was nicht durchbrennt.“ (Wartungsleiter Tanimoto / vor 4.811.880 Tagen)',
};

const modFlavors = {
  multishot: '„Ein Schuss reicht nicht? Feuere zwei gleichzeitig ab. Grob, aber mathematisch unschlagbar.“',
  split: '„Splitter nach dem Einschlag erwiesen sich als ideal, um enge Prüfsektoren auszufegen.“',
  enlarge: '„Eine Erweiterungseinheit, deren Leistungsbegrenzungsstift mit der Zange herausgezogen wurde.“ (Wartungsleiter Tanimoto / vor 4.812.512 Tagen)',
  small_enlarge: '„Kompakt, doch trügerisch. In eine freie Lücke gesteckt, verändert es deine Reichweite grundlegend.“',
  big_magazine: '„Munitionsgurt klemmt? Hau einmal drauf.“ (vor 4.812.660 Tagen)',
  mini_magazine: '„Von Hand im Feld angeschweißtes Zusatzmagazin.“',
  fast_reload: '„Doppelt gewickelte Auswurffedern. Klemm dir da einen Finger ein und der Knochen bricht.“',
  quick_reload: '„In hochrangigen Prüfungen ist schon die kürzeste Nachladepause tödlich.“',
  smooth: '„Schmiervorschrift von vor ****** Tagen. Gleitet irgendwie noch immer wie fabrikneu.“',
  impact: '„Jede entbehrliche Schaltung herausgerissen — nichts übrig als reine zerstörerische Masse.“',
  crusher: '„Ein Durchbruchmodul, einzig konstruiert, um den Schild von Einheit 21 (STEEL) zu sprengen.“ (vor 3.420.115 Tagen)',
  condenser: '„Stolz der Abteilung Zirkulation: speist Abwärme und Streuströme zurück in den Bus.“',
  catalyst: '„Gefährliches Reagenz, das Materialermüdung um ein Vielfaches beschleunigt. Mit Vorsicht handhaben.“',
  overclock: '„Dauerhaft mit 140 % Nenntakt betrieben. Wenn es qualmt, hast du ein gutes Exemplar erwischt.“',
  velocity: '„Mündungsgeschwindigkeit ist König. Feuere schnell genug, und das Projektil schlägt durch, ehe Ausweichroutinen erwachen.“ (Abteilung Kalkulation, Feuerkraft-Gruppe / vor 4.813.102 Tagen)',
  thermal_core: '„Hochtemperaturmodul, direkt aus den Reaktorplänen von Einheit 17 (HEATER) abgeleitet.“',
  inferno: '„Einmal entzündet, erlischt die Glut erst, wenn das Ziel zu Asche zerfällt.“',
  meltdown: '„Verbotener Wärmeregler, der die Schmelzpunkt-Telemetrie von Panzerungen in Echtzeit umschreibt.“',
  heatsink: '„Leite wenigstens die lokale Hitze ab, sonst schmilzt der ganze Frame samt Geschütz weg.“',
  precision: '„Schwachstellen-Analysechip, der Zielkoordinaten in 0,001 Sekunden auflöst.“',
  deadly_edge: '„Antriebs-Aufsatz, der die Schockwelle jedes kritischen Treffers verstärkt.“',
  pinpoint: '„Präzisions-Zielkern, destilliert aus den Gefechtslogs von Einheit 88 (SHOOTING STAR).“ (vor 418.100 Tagen)',
};

const keyPredecessorNames = [
  { no: 'No.04', call: 'VANGUARD', note: 'Erhaltenes Log eines frühen Prototyp-Frames. Daten aus einer Zeit, als noch Hoffnung bestand.' },
  { no: 'No.11', call: 'STRIDER', note: 'Telemetrie, aufgezeichnet bis zu dem Augenblick, als er bei Hochgeschwindigkeitstests in die Außenhülle prallte.' },
  { no: 'No.19', call: 'ASHEN', note: 'Ein brutaler Simulationsschlüssel, mit roher Gewalt bestanden — den Kern haarscharf vor dem thermischen Durchgehen.' },
  { no: 'No.27', call: 'BULWARK', note: '„Die Linie gehalten, ohne einen einzigen Schritt zu weichen. Meinst du, du schaffst das auch?“' },
  { no: 'No.38', call: 'PHANTOM', note: 'Koordinatendaten eines Geister-Frames, der ohne einen Kratzer an jedem Prüfer vorbeitanzte.' },
  { no: 'No.49', call: 'IRONCLAD', note: 'Ein unerbittliches Log einer Einheit, die die Abschlusszertifizierung ohne achtzig Prozent ihrer Panzerung erreichte.' },
  { no: 'No.56', call: 'ECLIPSE', note: '„Wenn jemand diese Bedingungen überlebt, steig an meiner Stelle höher hinauf.“' },
  { no: 'No.64', call: 'GALE', note: 'Aufzeichnung eines Frames, dessen absurde Feuerrate und Ausweichgeschwindigkeit jeden Sensor an den Anschlag trieben.' },
  { no: 'No.73', call: 'SOLARIS', note: 'Ein Einzelgänger der Abteilung Zirkulation, der den gesamten Sektor überhitzte, um sich ein Bestehen zu erzwingen.' },
  { no: 'No.81', call: 'RONIN', note: 'Chiffrierschlüssel eines stillen Vorgängers, der alle Schusswaffen abwarf und mit einem einzigen Säbel bestand.' },
  { no: 'No.85', call: 'CATALYST', note: 'Verschlüsselte Daten eines Experimental-Frames, der Prüfer mittels Statuseffekten von innen heraus auflöste.' },
  { no: 'No.92', call: 'ZERO-POINT', note: 'Unregistrierte Frame-Aufzeichnung aus der tiefen Epoche nach dem Überlauf der Anlagen-Uhr.' },
];

const stargazerDisplayCodes = {
  'CL-51': { code: 'ALG::2048', division: 'Abteilung Kalkulation', full: 'ALG::2048 // Abteilung Kalkulation' },
  'CL-54': { code: 'ALG::4096', division: 'Abteilung Kalkulation', full: 'ALG::4096 // Abteilung Kalkulation' },
  'CL-57': { code: 'ALG::8192', division: 'Abteilung Kalkulation', full: 'ALG::8192 // Abteilung Kalkulation' },
  'CL-58': { code: 'MK-7102/D', division: 'Abteilung Antrieb', full: 'MK-7102/D // Abteilung Antrieb' },
  'CL-59': { code: 'MK-7205/D', division: 'Abteilung Antrieb', full: 'MK-7205/D // Abteilung Antrieb' },
  'CL-60': { code: 'MK-7309/D', division: 'Abteilung Antrieb', full: 'MK-7309/D // Abteilung Antrieb' },
  'CL-61': { code: 'Σ-3104.C', division: 'Abteilung Zirkulation', full: 'Σ-3104.C // Abteilung Zirkulation' },
  'CL-62': { code: 'Ω-3208.C', division: 'Abteilung Zirkulation', full: 'Ω-3208.C // Abteilung Zirkulation' },
  'CL-63': { code: 'Φ-3316.C', division: 'Abteilung Zirkulation', full: 'Φ-3316.C // Abteilung Zirkulation' },
};

const protocolArchiveMeta = {
  'PROTO-CL-51': {
    code: 'STARGAZER // ALG::2048',
    title: 'Sternengucker-Spezifikation: Stern des Sperrfeuers',
    unlockHint: 'Sternengucker „Stern des Sperrfeuers“ auswählen',
    body: [
      stargazerFlavors['CL-51'],
      'Ein Sperrfeuer-Frame der Abteilung Kalkulation mit dorsalen Doppel-Geschützgondel-Flügeln und Unterarm-Railguns. Kombiniert Vollmagazin-Entleerung und Dauerfeuer-Rausch, um den Luftraum im Alleingang zu sättigen.',
    ],
  },
  'PROTO-CL-54': {
    code: 'STARGAZER // ALG::4096',
    title: 'Sternengucker-Spezifikation: Stern der Anomalie',
    unlockHint: 'Sternengucker „Stern der Anomalie“ auswählen',
    body: [
      stargazerFlavors['CL-54'],
      'Ein Experimental-Frame der Abteilung Kalkulation, bestückt mit dorsalen Trauma-, Magnetisiert- und Nachbeben-Ampullen. Macht jeden Treffer zum Vektor für den Strukturkollaps gegen schwere Panzerung.',
    ],
  },
  'PROTO-CL-57': {
    code: 'STARGAZER // ALG::8192',
    title: 'Sternengucker-Spezifikation: Stern des Sturms',
    unlockHint: 'Sternengucker „Stern des Sturms“ auswählen',
    body: [
      stargazerFlavors['CL-57'],
      'Ein Hochmobilitäts-Frame der Abteilung Kalkulation, befreit von überschüssiger Panzerung und ausgerüstet mit gepfeilten Klingenflügeln sowie Trugbild-Projektoren. Wandelt jedes Ausweichen in Gegenfeuer und Beschleunigung um.',
    ],
  },
  'PROTO-CL-58': {
    code: 'STARGAZER // MK-7102/D',
    title: 'Sternengucker-Spezifikation: Stern der Zertrümmerung',
    unlockHint: 'Sternengucker „Stern der Zertrümmerung“ auswählen',
    body: [
      stargazerFlavors['CL-58'],
      'Eine entscheidende Nahkampf-Spezifikation der Abteilung Antrieb mit schwerem Rammpfahl am rechten Arm und Abfang-Buckler links. Sobald die gegnerische Haltung bricht, strömt alle Energie in einen blendenden Vorstoß.',
    ],
  },
  'PROTO-CL-59': {
    code: 'STARGAZER // MK-7205/D',
    title: 'Sternengucker-Spezifikation: Stern der Bastion',
    unlockHint: 'Sternengucker „Stern der Bastion“ auswählen',
    body: [
      stargazerFlavors['CL-59'],
      'Ein superschwerer Frame der Abteilung Antrieb in hexagonaler dorsaler Bastionspanzerung und mehrschichtigen Reaktiv-Schultern. Fängt feindliche Anstürme frontal ab und säubert das Umfeld mit druckgeladenen Ladungs-Novas.',
    ],
  },
  'PROTO-CL-60': {
    code: 'STARGAZER // MK-7309/D',
    title: 'Sternengucker-Spezifikation: Stern der Schattenklinge',
    unlockHint: 'Sternengucker „Stern der Schattenklinge“ auswählen',
    body: [
      stargazerFlavors['CL-60'],
      'Ein ketzerischer Schwertmeister-Frame der Abteilung Antrieb ohne Schusswaffen und Schild — nur eine Hüftscheide und ein synchronisierter Schattenprojektor bleiben. Zerschneidet feindliches Feuer und streckt Ziele im Einklang mit seinem Schatten nieder.',
    ],
  },
  'PROTO-CL-61': {
    code: 'STARGAZER // Σ-3104.C',
    title: 'Sternengucker-Spezifikation: Stern der Versengung',
    unlockHint: 'Sternengucker „Stern der Versengung“ auswählen',
    body: [
      stargazerFlavors['CL-61'],
      'Ein Extrem-Thermalleistungs-Frame der Abteilung Zirkulation mit vier Solar-Radiatorflügeln und freiliegendem Reaktorkern. Verwandelt jeden Schlag in Schwarzkörper-Hitzezonen, die das Schlachtfeld verflüssigen.',
    ],
  },
  'PROTO-CL-62': {
    code: 'STARGAZER // Ω-3208.C',
    title: 'Sternengucker-Spezifikation: Stern der Entschlossenheit',
    unlockHint: 'Sternengucker „Stern der Entschlossenheit“ auswählen',
    body: [
      stargazerFlavors['CL-62'],
      'Ein hochaufragender Frame der Abteilung Zirkulation, dessen Panzerungsrisse zugleich als Leistungsverstärker dienen. Wandelt schiere Masse und Kampfnarben in Feuerkraft um und erreicht am Rand des Zusammenbruchs höchste Regeneration.',
    ],
  },
  'PROTO-CL-63': {
    code: 'STARGAZER // Φ-3316.C',
    title: 'Sternengucker-Spezifikation: Stern der Erneuerung',
    unlockHint: 'Sternengucker „Stern der Erneuerung“ auswählen',
    body: [
      stargazerFlavors['CL-63'],
      'Ein autonom reparierender Frame der Abteilung Zirkulation, gekrönt von Nanokristall-Flügeln und einem rotierenden Rücken-Halo. Leitet überschüssige Heilung in breite Wärmestrahlung um und vereint Angriff mit Überleben.',
    ],
  },
  'PROTO-SM-64': {
    code: 'KEYSTONE // SM-64',
    title: 'Verbotene Schaltung: Blutpreis',
    unlockHint: 'Schlüsselstein „Blutpreis“ erwerben',
    body: [
      keystoneFlavors['SM-64'],
      'Eine Außenrand-Architektur, die den Energiekern vollständig umgeht und die Frame-Lebensenergie direkt als Antriebsleistung verdrahtet. In Kombination mit starker Regeneration ermöglicht sie grenzenlose Dauerleistung.',
    ],
  },
  'PROTO-SM-65': {
    code: 'KEYSTONE // SM-65',
    title: 'Verbotene Schaltung: Rundum-Schild',
    unlockHint: 'Schlüsselstein „Rundum-Schild“ erwerben',
    body: [
      keystoneFlavors['SM-65'],
      'Gibt reguläres Blocken auf, um den Parieren-Bogen auf volle 360 Grad auszuweiten. Eine kompromisslose Abfang-Spezifikation, vorbehalten für Frames, die makelloses Timing ohne jeden Fehler treffen.',
    ],
  },
  'PROTO-SM-66': {
    code: 'KEYSTONE // SM-66',
    title: 'Verbotene Schaltung: Wurfsäbel',
    unlockHint: 'Schlüsselstein „Wurfsäbel“ erwerben',
    body: [
      keystoneFlavors['SM-66'],
      'Ein unorthodoxes Setup, das die Nahkampfklinge auf einer zurückkehrenden Flugbahn abfeuert. Tauscht Einzeltreffer-Leistung gegen Mehrfachtreffer auf mittlere Distanz und sichere Auslösung von Nahkampfeffekten.',
    ],
  },
  'PROTO-SM-67': {
    code: 'KEYSTONE // SM-67',
    title: 'Verbotene Schaltung: Doppel-Maschinenkanonen-Meisterschaft',
    unlockHint: 'Schlüsselstein „Doppel-Maschinenkanonen-Meisterschaft“ erwerben',
    body: [
      keystoneFlavors['SM-67'],
      'Entfernt Nahkampf-Aufhängungen, um an beiden Armen gleichzeitig Maschinenkanonen zu montieren. Treibt die Sperrfeuerdichte durch Zwei-Waffen-Synergie bis ans absolute Limit.',
    ],
  },
  'PROTO-SM-68': {
    code: 'KEYSTONE // SM-68',
    title: 'Verbotene Schaltung: Ladungsresonanz',
    unlockHint: 'Schlüsselstein „Ladungsresonanz“ erwerben',
    body: [
      keystoneFlavors['SM-68'],
      'Ein Hochrisiko-Bus, der Meister-, Champion- und Eisen-Ladungsschienen zusammenschließt. Der Gewinn einer Ladung kann über alle drei kaskadieren, während der Verlust einer einzigen den gesamten Stapel kollabieren lässt.',
    ],
  },
  'PROTO-SM-69': {
    code: 'KEYSTONE // SM-69',
    title: 'Verbotene Schaltung: Einäscherer',
    unlockHint: 'Schlüsselstein „Einäscherer“ erwerben',
    body: [
      keystoneFlavors['SM-69'],
      'Ein durchgehender Reaktor, dessen Wärmeleistung und Verbrauch bei Dauerfeuer quadratisch ansteigen. Auf Messers Schneide vor dem Kernstillstand erreicht er genug Hitze, um jede Panzerung zu schmelzen.',
    ],
  },
  'PROTO-SM-142': {
    code: 'KEYSTONE // SM-142',
    title: 'Verbotene Schaltung: Kritische Erosion',
    unlockHint: 'Schlüsselstein „Kritische Erosion“ erwerben',
    body: [
      keystoneFlavors['SM-142'],
      'Ein Strukturabbau-Algorithmus, der direkten Trefferschaden halbiert und im Gegenzug die Aufbau-Effizienz von Statuseffekten verfünffacht.',
    ],
  },
  'PROTO-SM-165': {
    code: 'KEYSTONE // SM-165',
    title: 'Verbotene Schaltung: Thermonukleare Kritikalität',
    unlockHint: 'Schlüsselstein „Thermonukleare Kritikalität“ erwerben',
    body: [
      keystoneFlavors['SM-165'],
      'Eine Quantenkern-Kalibrierung, die anhaltendem Hitzeschaden die Fähigkeit zu kritischen Treffern verleiht und die Grenze zwischen Krit- und Hitze-Builds aufbricht.',
    ],
  },
  'PROTO-SM-173': {
    code: 'KEYSTONE // SM-173',
    title: 'Verbotene Schaltung: Überlast-Umwandlung',
    unlockHint: 'Schlüsselstein „Überlast-Umwandlung“ erwerben',
    body: [
      keystoneFlavors['SM-173'],
      'Ein felderprobter Algorithmus, der den kritischen Multiplikator auf 100 % festlegt und dafür jeden kritischen Auslöser in verlässliche Verstärkung für allen Schaden und Haltungsabbau verwandelt.',
    ],
  },
};

const missionKeyFlavorTemplates = {
  daysAgo: (n) => `vor ${Number(n).toLocaleString('de-DE')} Tagen`,
  daysOverflow: 'vor ****** Tagen [ÜBERLAUF]',
  header: (no, call, driftAu, days) =>
    `Quelle: Test-Frame ${no} „${call}“ | Orbitaldrift +${driftAu} AU (${days})`,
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
  bossCommTitle: (bossName) => `Prüfer-Funkspruch: ${bossName}`,
  bossCommUnlockHint: (mId, bossName) =>
    `Mit M${mId}-Boss „${bossName}“ ins Gefecht gehen / Besiegen, um Nachkampf-Log zu entschlüsseln`,
  bossCommClearHint: (mId, bossName) =>
    `M${mId}-Boss „${bossName}“ besiegen, um den Nachkampf-Funkspruch zu entschlüsseln`,
  uberCommTitle: (uberName) => `UBER-Aufzeichnung: ${uberName}`,
  uberCommClearHint: (mId, uberName) =>
    `M${mId}-UBER-Boss „${uberName}“ besiegen, um den Nachkampf-Funkspruch zu entschlüsseln`,
  uniqueUnlockHint: 'Garantierter Zufalls-Drop von jedem UBER-Boss',
  uniqueModHeader: '[Einzigartige Signatur-Modifikatoren]',
  uniqueFlavorHeader: '[Log-Fragment]',
  uniqueRollRange: (formattedMin, min, max) => `${formattedMin} (Wertebereich: ${min}–${max})`,
};

NS.i18n.registerLocale('de', 'story', {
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
