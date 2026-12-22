# dsh-nurse-record-check 配置与规则参考

本文档汇总 `dsh-nurse-record-check` 的插件配置键、12 条内置规则明细、依据标准及护理记录材料格式契约。

## 插件配置键（`src/config.ts`）

| 键 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `rulesFile` | `string` | `rules/nurse-record.yaml` | 规则库文件路径（相对插件包根目录）；替换即可切换规则集 |
| `disabledRules` | `string[]` | `[]` | 要停用的规则 ID 列表；停用规则会列入 `skipped` |
| `onlyRules` | `string[]` | `[]` | 仅执行指定的规则 ID；留空表示执行全部规则 |
| `skipNotes` | `string` | `""` | 附加到每条 `skipped` 说明后的备注 |
| `timeoutMs` | `number` | `120000` | 工具协作式超时预算（毫秒） |

> 规则级阈值（如 `NR-004` 的 `maxHours`、`NR-008` 的 `maxAfterAdmission`、`NR-012` 的 `intervalHours`）保存在规则库 `rules/nurse-record.yaml` 的 `params` 中，不属于上述 5 个插件级配置键。

### Profile Patch 覆盖示例

```yaml
- insert:
    - id: dsh-nurse-record-check
      name: dsh-nurse-record-check
      config:
        disabledRules: [NR-011]
        skipNotes: 本机构暂未开展分级护理巡视核对
        timeoutMs: 60000
```

## 内置规则清单（`rules/nurse-record.yaml`）

| 规则 ID | 核对内容 | 严重级 |
|---|---|---|
| `NR-001` | 每条护理记录留下可追溯的记录人（工号与时间） | `error` |
| `NR-002` | 材料中的日期与时间按 24 小时制书写且可解析 | `error` |
| `NR-003` | 抢救记录的时间精确到分钟 | `error` |
| `NR-004` | 抢救记录在抢救结束后 6 小时内补记 | `error` |
| `NR-005` | 临时医嘱记录执行时间与执行护士签名 | `error` |
| `NR-006` | 执行时间不早于医嘱开立时间 | `info` |
| `NR-007` | 取消的医嘱记录取消信息与签名 | `error` |
| `NR-008` | 首次护理评估满足本机构配置的时限（出厂 `maxAfterAdmission` 留空，默认进 `skipped`） | `info` |
| `NR-009` | 跌倒与压力性损伤风险评估表留存 | `warn` |
| `NR-010` | 记录时间不早于所记录的事件 | `info` |
| `NR-011` | 巡视间隔与该记录所载护理级别的分级护理指导原则相符（特级护理及少于两条 `rounds` 记录时进 `skipped`） | `error` |
| `NR-012` | 护理记录书写频次满足本机构配置的策略（出厂 `intervalHours` 留空，默认进 `skipped`） | `info` |

## 依据标准

| 文件 | 文号 / 标准号 | 引用规则 |
|---|---|---|
| 《电子病历应用管理规范（试行）》 | 国卫办医发〔2017〕8号 | `NR-001`, `NR-006`, `NR-010` |
| 《病历书写基本规范》 | 卫医政发〔2010〕11号 | `NR-002`, `NR-003`, `NR-004`, `NR-005`, `NR-007`, `NR-010`, `NR-012` |
| 《医疗质量安全核心制度要点》 | 国卫医发〔2018〕8号 | `NR-003`, `NR-004` |
| 《卫生部办公厅关于在医疗机构推行表格式护理文书的通知》 | 卫办医政发〔2010〕125号 | `NR-005` |
| 《护理分级标准》 | WS/T 431—2023（代替 WS/T 431—2013，2024-02-01 施行） | `NR-008` |
| 《进一步改善护理服务行动计划（2023—2025年）》 | 国卫医政发〔2023〕16号 | `NR-009` |
| 《三级医院评审标准（2020年版）》 | 国卫医发〔2020〕26号 | `NR-009` |
| 《综合医院分级护理指导原则（试行）》 | 卫医政发〔2009〕49号 | `NR-011` |

## 材料格式（JSON / YAML）

不直接解析 `.docx` / `.xlsx` 二进制文件；需先整理为结构化 JSON 或 YAML（包含 `episode`、`records`、`orders`、`assessments` 四个顶层区块）：

```yaml
target: 内科三病区 2026-03-15 护理记录
episode:
  admittedAt: "2026-03-15 08:00"
  careLevel: level-2
  patientLabel: 样本患者甲
records:
  - id: REC-0001
    kind: rescue
    recordedAt: "2026-03-15 14:20"
    rescueEndedAt: "2026-03-15 13:50"
    nurseId: N10231
    orderId: ORD-1001
orders:
  - id: ORD-1001
    type: temporary
    orderedAt: "2026-03-15 10:00"
    execution: { executedAt: "2026-03-15 10:20", nurseId: N10231, outcome: executed }
    cancellation: { cancelledAt: "2026-03-15 10:10", reason: 患者外出检查 }
assessments:
  - kind: 跌倒坠床风险评估
    completedAt: "2026-03-15 09:40"
```
