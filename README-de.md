# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Achse 1 Isolation: Plugin Local-Only (kein Netzwerkzugriff durch das Plugin) · Achse 2 E2E-Datengrenze: `Egress: Unknown (Host-Managed)` (keine `E2E-Airgapped`-Garantie, abhängig vom Host-Modellendpunkt)

## Überblick

`dsh-nurse-record-check` ist ein lokales, offline-fähiges Nur-Lese-Plugin für DeepSeek Harness (DSH) für Pflegedienstleitungen und Stationsleitungen. Es liest einen strukturierten stationären Pflegeexport (`records`, `orders`, `assessments`, `episode` als JSON/YAML) und prüft anhand des versionierten Regelwerks `rules/nurse-record.yaml` (`NR-001`–`NR-012`) Signaturen und Personal-IDs, 24-Stunden-Zeitstempel, minutengenaue Reanimationszeiten und 6-Stunden-Nachtragsfristen, Ausführungs-/Stornierungssignaturen temporärer Anordnungen, Sturz- und Dekubitus-Risikobögen sowie Pflegegrad-Visitenintervalle, und liefert eine prüfbare Abweichungsliste mit Normzitaten.

![dsh-nurse-record-check Tool-Karte](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Schnellstart

1. Plugin in DSH installieren und aktivieren:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Mit dem mitgelieferten Beispiel (`samples/quickstart/input/NR-001-unsafe.yaml`) im Chat starten:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Erwartetes Ergebnis lokal offline reproduzieren:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Erwartete Zusammenfassung: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (vollständige Ausgabe in `samples/quickstart/expected/result.json`).

![Schnellstart-Screenshot](docs/assets/quickstart.png)

## Kernfunktionen

- **12 Regeln über vier Pflegedatenströme (`NR-001`–`NR-012`)**: Prüft nachvollziehbare Signaturen/IDs (`NR-001`), 24-Stunden-Zeitstempel (`NR-002`), minutengenaue Reanimationszeiten und 6-Stunden-Nachtragsfrist (`NR-003`, `NR-004`), Ausführung/Stornierung und Reihenfolge temporärer Anordnungen (`NR-005`–`NR-007`), Risikobewertungen (`NR-009`), Ereignis-vor-Eintrag-Chronologie (`NR-010`) sowie Visitenintervalle (`NR-011`).
- **Keine erfundenen Klinikschwellenwerte (`NR-008`, `NR-012`)**: Frist für die Pflege-Ersteinschätzung (`maxAfterAdmission`) und Dokumentationsfrequenz (`intervalHours`) sind ab Werk leer und landen in `skipped`, bis das Krankenhaus sie konfiguriert — so wird die ärztliche 24-Stunden-Aufnahmefrist nicht fälschlich übertragen.
- **Wörtliche Zitatbasis aus 8 öffentlichen Normen**: Gestützt auf 8 offizielle Dokumente einschließlich `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` und `WS/T 431—2023`, mit wörtlicher Zitatprüfung und Schweregrad-Deckelung beim Laden.
- **Reine Prüffunktion**: `src/check.ts` arbeitet ohne I/O, Systemuhr oder Modellaufrufe und liefert reproduzierbare Ergebnisse samt Parse-`warnings`.
- **Nebenwirkungsfreier Nur-Lese-Betrieb**: Kein Netzwerk, keine Veränderung von Quelldateien, keine lokalen Kopien.

## Funktionsweise

![dsh-nurse-record-check Ablaufdiagramm](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

Das Plugin registriert ein einziges Werkzeug, `nurse_record_check`. Es lädt einen JSON- oder YAML-Export (`records`, `orders`, `assessments`, `episode`), führt die 12 Regeln aus `rules/nurse-record.yaml` aus und liefert strukturierte `issues` (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), `skipped`-Gründe und `warnings`.

## Befehle, Werkzeuge & Oberfläche

| Werkzeug | Zweck | Wichtige Parameter |
|---|---|---|
| `nurse_record_check` | Führt `NR-001`–`NR-012` auf Pflegeberichten, Anordnungen und Assessments aus | `file`, `material` |

Alle Konfigurationsschlüssel, die 12-Regel-Tabelle, die 8 Normen und das Eingabeschema finden sich in [docs/configuration.md](docs/configuration.md). Die Ausgabe erfolgt über Standard-DSH-Tool-Karten.

## Konfiguration

Alle 5 Plugin-Schlüssel (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) lassen sich in `cordis.yml` / Profile-Patches setzen. Regel-Schwellenwerte (`maxHours` bei `NR-004`, `maxAfterAdmission` bei `NR-008`, `intervalHours` bei `NR-012`) werden in `rules/nurse-record.yaml` unter `params` gepflegt. Details siehe [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Berechtigungen**: Liest nur benutzerseitig angegebene lokale Exporte (`writes: []`, `network: false`, `external: []`). Kein Netzwerk, keine Modellaufrufe, kein Schreiben auf Datenträger.
- **Klinische & QS-Grenze**: Meldet ausschließlich wörtliche Abweichungen gegenüber zitierten Klauseln; bewertet keine klinische Angemessenheit, ersetzt keine Pflege-Scorecard und keine manuelle Prüfung durch die Pflegedienstleitung. Die Ausgabe trägt einen festen Haftungsausschluss.
- **Klare Abgrenzung**: Deckt nur stationäre Pflegedokumentation ab; nutzen Sie `dsh-medrec-qc` für Krankenblatt-Deckblätter und `dsh-icd-rule-check` für ICD-Kodierregeln.
- **Eingabeformat**: Binäre `.docx`- und `.xlsx`-Dateien werden nicht direkt geparst; exportieren Sie sie zuvor in strukturiertes JSON oder YAML.

## Kompatibilität

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Paketmanager**: `pnpm@11.28.5`
- **Laufzeit**: Vollständig lokal und offline unter Windows / macOS / Linux

## Erweiterungen & fortgeschrittene Nutzung

- **Klinikrichtlinien hinterlegen**: Kopieren Sie `rules/nurse-record.yaml`, setzen Sie in `params` `maxAfterAdmission` für `NR-008` sowie `intervalHours` für `NR-012` und verweisen Sie per `rulesFile` darauf.
- **Regel-Teilmengen**: Nutzen Sie `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` oder `disabledRules` im Profile-Patch für stationsspezifische Prüfungen.

## FAQ

**F: Warum erscheinen `NR-008`, `NR-011` oder `NR-012` unter `skipped`?**
A: `NR-008` und `NR-012` werden ohne Schwellenwert ausgeliefert, bis das Haus sie konfiguriert; `NR-011` überspringt Sonderpflege (ohne festes Intervall) oder Datensätze mit weniger als zwei `rounds`-Einträgen.

**F: Lösen unlesbare Zeitstempel nachfolgende Fristfehler aus?**
A: Nein. `NR-002` meldet den nicht parsbaren Wert und schließt den Eintrag von weiteren Fristprüfungen aus, um Folgemeldungen zu vermeiden.

**F: Gilt `NR-005` auch für Daueranordnungen?**
A: Nein. `NR-005` prüft ausschließlich temporäre Anordnungen (`temporary`) und erzwingt keine Signaturfrist nach Durchführung.

## Ökosystem & Interoperabilität

`dsh-nurse-record-check` gehört zur PerryLink-Plugin-Familie für DeepSeek Harness und bildet zusammen mit `dsh-medrec-qc` und `dsh-icd-rule-check` eine Werkzeugkette für medizinische Dokumentations-QS. Vollständiger Katalog unter [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` führt `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` und `check:lockfile` aus. Weitere Hinweise in [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) und [SECURITY.md](SECURITY.md). Lizenziert unter [Apache-2.0](LICENSE).
