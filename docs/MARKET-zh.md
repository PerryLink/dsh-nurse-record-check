# 护理记录核对（`dsh-nurse-record-check`）

面向护理部与病区护士长的 DeepSeek Harness（DSH）纯本地只读核查插件。读取一次住院过程的结构化导出材料（`records`、`orders`、`assessments`、`episode`，JSON/YAML 格式），依据版本化规则库 `rules/nurse-record.yaml`（`NR-001`–`NR-012`）输出带公开条款出处的逐条复核差异清单。

![护理记录核对工具卡片截图](assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## 适用场景与核心价值

- **四类护理数据一次核对（`NR-001`–`NR-012`）**：覆盖记录人签名与工号（`NR-001`）、24 小时制时间戳格式解析（`NR-002`）、抢救记录分钟精度与 6 小时补记时限（`NR-003`、`NR-004`）、临时医嘱执行/取消记录与时间先后（`NR-005`–`NR-007`）、跌倒与压力性损伤风险评估表留存（`NR-009`）、事件与记录先后（`NR-010`）及分级护理巡视间隔（`NR-011`）。
- **本院策略留空不臆断（`NR-008`、`NR-012`）**：首次护理评估时限（`maxAfterAdmission`）与护理记录书写频次（`intervalHours`）出厂留空并默认归入 `skipped`，避免将医师入院记录的 24 小时口径误套用到护理评估。
- **8 份公开文件逐字引文底座**：覆盖《病历书写基本规范》（卫医政发〔2010〕11号）、《电子病历应用管理规范（试行）》（国卫办医发〔2017〕8号）、《医疗质量安全核心制度要点》（国卫医发〔2018〕8号）、《护理分级标准》（WS/T 431—2023）等 8 份公开文件，加载期校验逐字摘录与依据封顶。
- **纯本地只读与可复现核心**：`src/check.ts` 无 I/O、无时钟、无模型调用；插件声明 `network: false`、`writes: []`、`external: []`，不改写源文件、不外传数据。

## 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

随包样例 `samples/quickstart/input/NR-001-unsafe.yaml` 预期输出：`nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`，`skipped: 9`（详见 `samples/quickstart/expected/result.json`）。

![快速上手运行截图](assets/quickstart.png)

## 权限、边界与分工

- **权限范围**：仅读取用户指定的本地 JSON/YAML 导出文件；不直接解析 `.docx` / `.xlsx` 二进制文件。
- **临床与质控边界**：仅报告护理文书数据与所引条款之间的字面差异，不判定临床或护理过程是否恰当、不作为护理质量评分卡、不替代护理部人工复核；输出固定附带免责声明。
- **工具链分工**：本插件仅核对住院护理文书；病案首页质控请配合 `dsh-medrec-qc`，ICD 编码规则核查请配合 `dsh-icd-rule-check`。
