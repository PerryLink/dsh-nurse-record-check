# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · 軸 1 執行隔離：Plugin Local-Only（外掛零外聯） · 軸 2 端到端資料邊界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自證，取決於宿主機模型端點）

### 裝完後第一句試試

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

## 簡介

`dsh-nurse-record-check` 是一款面向護理部與病房護理長的 DeepSeek Harness（DSH）純本地唯讀核查外掛。外掛讀取一次住院過程的結構化匯出材料（護理記錄 `records`、醫囑 `orders`、評估表 `assessments` 與住院資訊 `episode`，JSON/YAML 格式），依據版本化規則庫 `rules/nurse-record.yaml`（`NR-001`–`NR-012`）逐條核對記錄人簽名與時間、24 小時制時間戳格式、搶救記錄分鐘精度與 6 小時內補記、臨時醫囑執行與取消簽名、跌倒與壓力性損傷風險評估表留存及分級護理巡視間隔，輸出附條款出處的複核差異清單。

![dsh-nurse-record-check 工具卡片截圖](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## 快速上手

1. 在 DSH 中安裝並啟用外掛：

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. 在對話中使用隨包快速體驗樣例（`samples/quickstart/input/NR-001-unsafe.yaml`）：

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. 如需在本地倉庫目錄離線重現預期結果，可執行：

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

預期摘要：`nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`，`skipped: 9`（完整結果見 `samples/quickstart/expected/result.json`）。

![快速上手執行截圖](docs/assets/quickstart.png)

## 核心能力

- **四類護理材料一次核對（`NR-001`–`NR-012`）**：覆蓋護理記錄簽名與工號（`NR-001`）、24 小時制時間解析（`NR-002`）、搶救記錄分鐘精度與 6 小時補記（`NR-003`、`NR-004`）、臨時醫囑執行/取消記錄與時間先後（`NR-005`–`NR-007`）、風險評估表留存（`NR-009`）、事件與記錄先後（`NR-010`）及分級護理巡視間隔（`NR-011`）。
- **本機構可配策略預設不臆斷（`NR-008`、`NR-012`）**：首次護理評估時限（`maxAfterAdmission`）與護理記錄書寫頻次（`intervalHours`）出廠留空，預設歸入 `skipped`，不把針對醫師入院記錄的 24 小時口徑誤套至護理評估。
- **8 份權威文件逐字引文底座**：規則庫覆蓋《病歷書寫基本規範》（衛醫政發〔2010〕11號）、《電子病歷應用管理規範（試行）》（國衛辦醫發〔2017〕8號）、《醫療品質安全核心制度要點》（國衛醫發〔2018〕8號）、《護理分級標準》（WS/T 431—2023）等 8 份公開文件，載入期強制校驗逐字摘錄與依據封頂。
- **純函式檢查核心**：`src/check.ts` 為無 I/O、無時鐘、無模型呼叫的純函式，結果完全可重現，並附帶 `warnings` 回報解析期非致命提示。
- **零副作用唯讀執行**：不聯網、不改寫來源檔案、不落盤保存副本。

## 工作原理

![dsh-nurse-record-check 工作流程圖](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

外掛註冊單一工具 `nurse_record_check`。呼叫時讀取 JSON/YAML 格式的住院護理匯出材料（`records`、`orders`、`assessments`、`episode`），載入 `rules/nurse-record.yaml` 並逐條執行 12 條規則，輸出結構化 `issues`（含 `ruleId`、`severity`、`locator`、`found`、`expected`、`basis`）、`skipped` 清單及 `warnings`。

## 命令、工具與介面

| 工具名 | 作用 | 主要參數 |
|---|---|---|
| `nurse_record_check` | 對住院護理記錄、醫囑與評估表執行 `NR-001`–`NR-012` 核查 | `file`、`material` |

完整外掛設定鍵、12 條規則明細、8 份依據標準與材料格式範例詳見 [docs/configuration.md](docs/configuration.md)。外掛不新增獨立面板或斜線命令，結果透過 DSH 工具卡片展示。

## 設定

全部 5 個外掛設定鍵（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）可在 `cordis.yml` / profile patch 中調整；規則級閾值（如 `NR-004` 的 `maxHours`、`NR-008` 的 `maxAfterAdmission`、`NR-012` 的 `intervalHours`）在 `rules/nurse-record.yaml` 的 `params` 中維護。完整設定表與範例見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **權限聲明**：僅讀取使用者指定的本地匯出材料（`writes: []`、`network: false`、`external: []`），不聯網、不呼叫模型、不寫入磁碟。
- **臨床與質控邊界**：外掛僅報出護理文書匯出資料與所引條款之間的字面不符，不判定診療或護理過程是否恰當、不作為護理品質評分卡，亦不替代護理部人工複核；輸出經措辭守衛處理並固定附帶免責聲明。
- **明確分工**：本外掛僅核對住院護理文書；病案首頁質控請使用 `dsh-medrec-qc`，ICD 編碼規則請使用 `dsh-icd-rule-check`。
- **輸入格式限制**：不直接解析 `.docx` / `.xlsx` 二進位檔案，需先轉為結構化 JSON 或 YAML。

## 相容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **套件管理器**：`pnpm@11.28.5`
- **執行方式**：純本地離線，支援 Windows / macOS / Linux

## 擴展與進階

- **設定本院首次評估與記錄頻次**：複製 `rules/nurse-record.yaml`，在 `params` 中為 `NR-008` 填入 `maxAfterAdmission`、為 `NR-012` 填入 `intervalHours`，透過 `rulesFile` 載入生效。
- **聚焦核心規則**：在 profile patch 中設定 `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` 或透過 `disabledRules` 按病房裁剪檢查面。

## FAQ

**Q：為什麼 `NR-008`、`NR-011`、`NR-012` 有時會出現在 `skipped` 中？**
A：`NR-008` 與 `NR-012` 出廠閾值留空，未由本院設定前預設歸入 `skipped`；`NR-011` 在特級護理（指導原則未給出具體間隔）或可比 `rounds` 巡視記錄少於兩條時同樣歸入 `skipped`。

**Q：匯出檔案裡有無法解析的時間值，會連帶觸發時限錯誤嗎？**
A：不會。`NR-002` 會先報出不可解析的時間值，該記錄隨後不再參與各條時限比對，避免重複誤報。

**Q：`NR-005` 適用於長期醫囑嗎？**
A：不適用。`NR-005` 僅針對臨時醫囑（`temporary`），且不檢查執行後多久簽名（國家規範未設定簽名時限）。

## 生態與互操作

`dsh-nurse-record-check` 屬於 PerryLink DeepSeek Harness 外掛家族，可與 `dsh-medrec-qc`、`dsh-icd-rule-check` 組成醫療文書質控工具鏈。完整家族目錄見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` 依序執行 `typecheck`、`test`、`check:citations`、`check:readmes`、`verify:self-contained` 與 `check:lockfile`。問題排查見 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)，變更記錄見 [CHANGELOG.md](CHANGELOG.md)，安全揭露見 [SECURITY.md](SECURITY.md)。本專案採用 [Apache-2.0](LICENSE) 授權條款。
