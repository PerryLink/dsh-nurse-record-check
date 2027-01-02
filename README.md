# dsh-nurse-record-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**6,847**（2026-10-07 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-nurse-record-check)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

## 简介

`dsh-nurse-record-check` 是一款面向护理部与病区护士长的 DeepSeek Harness（DSH）纯本地只读核查插件。插件读取一次住院过程的结构化导出材料（护理记录 `records`、医嘱 `orders`、评估表 `assessments` 与住院信息 `episode`，JSON/YAML 格式），依据版本化规则库 `rules/nurse-record.yaml`（`NR-001`–`NR-012`）逐条核对记录人签名与时间、24 小时制时间戳格式、抢救记录分钟精度与 6 小时内补记、临时医嘱执行与取消签名、跌倒与压力性损伤风险评估表留存及分级护理巡视间隔，输出带条款出处的复核差异清单。

![dsh-nurse-record-check 工具卡片截图](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## 快速上手

1. 在 DSH 中安装并启用插件：

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. 在对话中使用随包快速体验样例（`samples/quickstart/input/NR-001-unsafe.yaml`）：

```text
用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。
```

3. 如需在本地仓库目录离线复现预期结果，可执行：

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

预期摘要：`nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`，`skipped: 9`（完整结果见 `samples/quickstart/expected/result.json`）。

![快速上手运行截图](docs/assets/quickstart.png)


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **四类护理材料一次核对（`NR-001`–`NR-012`）**：覆盖护理记录签名与工号（`NR-001`）、24 小时制时间解析（`NR-002`）、抢救记录分钟精度与 6 小时补记（`NR-003`、`NR-004`）、临时医嘱执行/取消记录与时间先后（`NR-005`–`NR-007`）、风险评估表留存（`NR-009`）、事件与记录先后（`NR-010`）及分级护理巡视间隔（`NR-011`）。
- **本机构可配策略默认不臆断（`NR-008`、`NR-012`）**：首次护理评估时限（`maxAfterAdmission`）与护理记录书写频次（`intervalHours`）出厂留空，默认归入 `skipped`，不把针对医师入院记录的 24 小时口径错误套用到护理评估上。
- **8 份权威文件逐字引文底座**：规则库覆盖《电子病历应用管理规范（试行）》《病历书写基本规范》《医疗质量安全核心制度要点》《护理分级标准》（WS/T 431—2023）等 8 份公开文件，加载期强制校验逐字摘录与依据封顶。
- **纯函数检查核心**：`src/check.ts` 为无 I/O、无时钟、无模型调用的纯函数，结果完全可复现，并附带 `warnings` 上报解析期非致命提示。
- **零副作用只读执行**：不联网、不改写源文件、不落盘保存副本。

## 工作原理

![dsh-nurse-record-check 工作流程图](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

插件注册单个工具 `nurse_record_check`。调用时读取 JSON/YAML 格式的住院护理导出材料（`records`、`orders`、`assessments`、`episode`），加载 `rules/nurse-record.yaml` 并逐条执行 12 条规则，输出结构化 `issues`（含 `ruleId`、`severity`、`locator`、`found`、`expected`、`basis`）、`skipped` 列表及 `warnings`。

## 命令、工具与界面

| 工具名 | 作用 | 主要参数 |
|---|---|---|
| `nurse_record_check` | 对住院护理记录、医嘱与评估表执行 `NR-001`–`NR-012` 核查 | `file`、`material` |

完整插件配置键、12 条规则明细、8 份依据标准及材料格式示例详见 [docs/configuration.md](docs/configuration.md)。插件不新增独立面板或斜杠命令，结果通过 DSH 工具卡片展示。

## 配置

全部 5 个插件配置键（`rulesFile`、`disabledRules`、`onlyRules`、`skipNotes`、`timeoutMs`）可在 `cordis.yml` / profile patch 中调整；规则级阈值（如 `NR-004` 的 `maxHours`、`NR-008` 的 `maxAfterAdmission`、`NR-012` 的 `intervalHours`）在 `rules/nurse-record.yaml` 的 `params` 中维护。完整配置表与示例见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **权限声明**：仅读取用户指定的本地导出材料（`writes: []`、`network: false`、`external: []`），不联网、不调用模型、不写盘。
- **临床与质控边界**：插件仅报出护理文书导出数据与所引条款之间的字面不符，不判定诊疗或护理过程是否恰当、不作为护理质量评分卡、也不替代护理部人工复核；输出经措辞守卫处理并固定附带免责声明。
- **明确分工**：本插件仅核对住院护理文书；病案首页质控请使用 [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)，ICD 编码规则请使用 [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)。
- **输入格式限制**：不直接解析 `.docx` / `.xlsx` 二进制文件，需先转为结构化 JSON 或 YAML。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **包管理器**：`pnpm@11.7.0`
- **运行方式**：纯本地离线，支持 Windows / macOS / Linux

## 扩展与进阶

- **配置本院首次评估与记录频次**：复制 `rules/nurse-record.yaml`，在 `params` 中为 `NR-008` 填入 `maxAfterAdmission`、为 `NR-012` 填入 `intervalHours`，通过 `rulesFile` 加载生效。
- **聚焦核心规则**：在 profile patch 中设置 `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` 或通过 `disabledRules` 按病区裁剪检查面。

## FAQ

**Q：为什么 `NR-008`、`NR-011`、`NR-012` 有时会出现在 `skipped` 中？**
A：`NR-008` 与 `NR-012` 出厂阈值留空，未由本院配置前默认进 `skipped`；`NR-011` 在特级护理（指导原则未给出具体间隔）或可比 `rounds` 巡视记录少于两条时同样归入 `skipped`。

**Q：导出文件里有无法解析的时间值，会连带触发时限错误吗？**
A：不会。`NR-002` 会先报出不可解析的时间值，该记录随后不再参与各条时限比对，避免重复误报。

**Q：`NR-005` 适用于长期医嘱吗？**
A：不适用。`NR-005` 仅针对临时医嘱（`temporary`），且不检查执行后多久签名（国家规范未设定签名时限）。

## 生态与互操作

`dsh-nurse-record-check` 属于 PerryLink DeepSeek Harness 插件家族（99 个 Apache-2.0 插件），可与 [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)、[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) 组成医疗文书质控工具链。完整家族目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` 依次执行 `typecheck`、`test`、`check:citations`、`check:readmes`、`verify:self-contained` 与 `check:lockfile`。问题排查见 [TROUBLESHOOTING.md](TROUBLESHOOTING.md)，变更记录见 [CHANGELOG.md](CHANGELOG.md)，安全披露见 [SECURITY.md](SECURITY.md)。本项目基于 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- /automd:footer -->
