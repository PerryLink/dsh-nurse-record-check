# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 軸1 実行分離：Plugin Local-Only（外部通信なし） · 軸2 E2E データ境界：`Egress: Unknown (Host-Managed)`（ホストのモデル接続先に依存し、`E2E-Airgapped` 保証ではありません）

## 概要

`dsh-nurse-record-check` は、看護部・病棟師長向けの DeepSeek Harness（DSH）完全ローカル読み取り専用チェックプラグインです。1 入院エピソードの構造化エクスポート（看護記録 `records`、指示 `orders`、評価票 `assessments`、入院情報 `episode` の JSON/YAML）を読み込み、バージョン管理されたルール集 `rules/nurse-record.yaml`（`NR-001`–`NR-012`）に基づいて署名・24 時間表記タイムスタンプ・救命処置記録の分単位精度と 6 時間以内補記・臨時指示の実施／中止署名・転倒／褥瘡リスク評価票の記録・看護分類別の巡視間隔を照合し、根拠条項付きの差分一覧を出力します。

![dsh-nurse-record-check ツールカード](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## クイックスタート

1. DSH でプラグインをインストールして有効化します：

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. 同梱サンプル（`samples/quickstart/input/NR-001-unsafe.yaml`）をチャットで実行します：

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. リポジトリディレクトリでオフライン再現検証を行う場合：

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

期待されるサマリー：`nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`、`skipped: 9`（詳細は `samples/quickstart/expected/result.json`）。

![クイックスタート実行画面](docs/assets/quickstart.png)

## 主な機能

- **4 系統の看護データを一括照合（`NR-001`–`NR-012`）**：署名と職員 ID（`NR-001`）、24 時間表記時刻パース（`NR-002`）、救命記録の分精度と 6 時間以内補記（`NR-003`、`NR-004`）、臨時指示の実施／中止署名と時系列（`NR-005`–`NR-007`）、転倒・褥瘡リスク評価票（`NR-009`）、事象と記録の前後関係（`NR-010`）、看護分類別巡視間隔（`NR-011`）を網羅します。
- **院内基準の勝手な補完をしない設計（`NR-008`、`NR-012`）**：初回看護評価期限（`maxAfterAdmission`）および記録頻度（`intervalHours`）は初期状態で未設定（`skipped`）とし、医師入院記録の 24 時間基準を看護評価へ誤適用しません。
- **8 件の公開規範に基づく逐語引用ベース**：`卫医政发〔2010〕11号`、`国卫办医发〔2017〕8号`、`国卫医发〔2018〕8号`、`WS/T 431—2023` など 8 件の公開文書をルールロード時に逐語検証し、重大度上限を強制します。
- **純粋関数コア**：`src/check.ts` は I/O・クロック参照・モデル呼び出しを一切行わない純粋関数で、再現性の高い結果とパース時の `warnings` を返します。
- **副作用ゼロの読み取り専用実行**：外部通信・元ファイル改変・ローカル保存を行いません。

## 動作の仕組み

![dsh-nurse-record-check ワークフロー図](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

プラグインは単一ツール `nurse_record_check` を登録します。JSON/YAML の入院看護データ（`records`、`orders`、`assessments`、`episode`）を読み込み、`rules/nurse-record.yaml` の 12 ルールを評価して構造化 `issues`（`ruleId`、`severity`、`locator`、`found`、`expected`、`basis`）、`skipped` 理由、および `warnings` を返します。

## コマンド・ツール・UI

| ツール名 | 用途 | 主なパラメータ |
|---|---|---|
| `nurse_record_check` | 入院看護記録・指示・評価票に対して `NR-001`–`NR-012` を実行 | `file`、`material` |

全設定キー、12 ルール一覧、8 件の根拠規範、入力スキーマは [docs/configuration.md](docs/configuration.md) を参照してください。独自パネルやスラッシュコマンドは追加せず、DSH 標準ツールカードで結果を表示します。

## 設定

5 つのプラグイン設定キー（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）は `cordis.yml` または profile patch で設定できます。ルール単位のしきい値（`NR-004` の `maxHours`、`NR-008` の `maxAfterAdmission`、`NR-012` の `intervalHours`）は `rules/nurse-record.yaml` の `params` で管理します。詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・既知の制限

- **権限**：ユーザーが指定したローカル出力のみを読み取り（`writes: []`、`network: false`、`external: []`）、通信・モデル呼び出し・書き込みは行いません。
- **臨床・品質管理の境界**：引用条項とデータ間の字面上の差分のみを提示し、診療・看護の妥当性評価や看護スコアカード、看護部による人手確認の代替にはなりません。出力には免責事項が必ず付与されます。
- **プラグイン間の役割分担**：本プラグインは入院看護記録のみを対象とします。退院サマリー／病案首頁の品質確認には `dsh-medrec-qc`、ICD コーディング規則には `dsh-icd-rule-check` を使用してください。
- **入力形式の制限**：`.docx` / `.xlsx` バイナリは直接解析しないため、事前に構造化 JSON または YAML へ変換してください。

## 互換性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**：`^24.22.3 || >=26.13.1`
- **パッケージマネージャ**：`pnpm@11.28.5`
- **実行環境**：完全オフライン・ローカル実行（Windows / macOS / Linux）

## 拡張と応用

- **院内ルール（初回評価期限・記録頻度）の適用**：`rules/nurse-record.yaml` を複製し、`params` で `NR-008` に `maxAfterAdmission`、`NR-012` に `intervalHours` を設定して `rulesFile` から読み込みます。
- **病棟別のルール絞り込み**：profile patch で `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` や `disabledRules` を指定します。

## FAQ

**Q：`NR-008`、`NR-011`、`NR-012` が `skipped` に分類されるのはなぜですか？**
A：`NR-008` と `NR-012` は院内基準が設定されるまで初期状態で未設定のため `skipped` になります。`NR-011` は特級看護（明確な固定間隔なし）または比較可能な `rounds` 記録が 2 件未満の場合に `skipped` になります。

**Q：解析不能な時刻が含まれると、連鎖的に期限違反が誤検出されますか？**
A：いいえ。`NR-002` が解析不能な時刻を検出したうえで、その記録を後続の期限比較から除外し、重複誤報を防ぎます。

**Q：`NR-005` は長期指示にも適用されますか？**
A：いいえ。`NR-005` は臨時指示（`temporary`）のみを対象とし、実施後の署名期限までは強制しません。

## エコシステムと相互運用

`dsh-nurse-record-check` は PerryLink DeepSeek Harness プラグイン群の一部であり、`dsh-medrec-qc` や `dsh-icd-rule-check` と組み合わせて医療文書品質管理ワークフローを構築できます。全体一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` は `typecheck`、`test`、`check:citations`、`check:readmes`、`verify:self-contained`、`check:lockfile` を順に実行します。詳細は [TROUBLESHOOTING.md](TROUBLESHOOTING.md)、[CHANGELOG.md](CHANGELOG.md)、[SECURITY.md](SECURITY.md) を参照してください。ライセンスは [Apache-2.0](LICENSE) です。
