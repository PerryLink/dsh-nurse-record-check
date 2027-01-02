# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 축 1 실행 격리: Plugin Local-Only(플러그인 외부 통신 없음) · 축 2 종단간 데이터 경계: `Egress: Unknown (Host-Managed)`(호스트 모델 엔드포인트에 따름, `E2E-Airgapped` 보증 아님)

## 개요

`dsh-nurse-record-check`는 간호부와 병동 수간호사를 위한 DeepSeek Harness(DSH) 오프라인 로컬 읽기 전용 점검 플러그인입니다. 입원 에피소드 1건의 구조화된 내보내기 자료(간호기록 `records`, 처방 `orders`, 평가표 `assessments`, 입원 정보 `episode`, JSON/YAML)를 읽어 버전 관리 규칙 `rules/nurse-record.yaml`(`NR-001`–`NR-012`)에 따라 서명 및 사번, 24시간제 타임스탬프 형식, 응급처치 기록 분 단위 정밀도와 6시간 이내 보완 기록, 임시 처방 수행/취소 서명, 낙상·욕창 위험평가표 보존, 간호등급별 순회 간격을 대조하고 조항 출처가 포함된 검토 차이 목록을 출력합니다.

![dsh-nurse-record-check 도구 카드](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## 빠른 시작

1. DSH에서 플러그인을 설치하고 활성화합니다:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. 대화창에서 내장 샘플(`samples/quickstart/input/NR-001-unsafe.yaml`)로 실행합니다:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. 로컬 저장소에서 예상 결과를 오프라인 재현하려면:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

예상 요약: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9`(전체 출력: `samples/quickstart/expected/result.json`).

![빠른 시작 실행 화면](docs/assets/quickstart.png)

## 핵심 기능

- **4개 간호 데이터 영역 일괄 점검(`NR-001`–`NR-012`)**: 서명과 사번(`NR-001`), 24시간제 시각 파싱(`NR-002`), 응급 기록 분 단위 정밀도 및 6시간 보완 기한(`NR-003`, `NR-004`), 임시 처방 수행/취소 서명과 선후 관계(`NR-005`–`NR-007`), 낙상·욕창 위험평가표 보존(`NR-009`), 사건과 기록의 시간 순서(`NR-010`), 등급별 순회 간격(`NR-011`)을 점검합니다.
- **병원별 정책 임의 추정 금지(`NR-008`, `NR-012`)**: 최초 간호평가 기한(`maxAfterAdmission`)과 기록 작성 주기(`intervalHours`)는 출고 시 비워 두어 기본적으로 `skipped`로 처리하며, 의사의 24시간 입원기록 기준을 간호평가에 오적용하지 않습니다.
- **8개 공개 규범 원문 인용 기반**: `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号`, `WS/T 431—2023` 등 8개 공개 문서를 로드 시 원문 검증하고 심각도 상한을 강제합니다.
- **순수 함수 검사 코어**: `src/check.ts`는 I/O, 시계 조회, 모델 호출이 없는 순수 함수로 재현 가능한 결과와 파싱 `warnings`를 반환합니다.
- **부작용 없는 읽기 전용 실행**: 네트워크 접근, 원본 수정, 디스크 저장을 수행하지 않습니다.

## 작동 방식

![dsh-nurse-record-check 워크플로 다이어그램](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

플러그인은 단일 도구 `nurse_record_check`를 등록합니다. JSON/YAML 형식의 입원 간호 내보내기(`records`, `orders`, `assessments`, `episode`)를 읽어 `rules/nurse-record.yaml`의 12개 규칙을 평가하고 구조화된 `issues`(`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), `skipped` 사유 및 `warnings`를 반환합니다.

## 명령, 도구 및 UI

| 도구 | 용도 | 주요 매개변수 |
|---|---|---|
| `nurse_record_check` | 입원 간호기록·처방·평가표에 대해 `NR-001`–`NR-012` 실행 | `file`, `material` |

전체 설정 키, 12개 규칙 표, 8개 인용 규범 및 입력 스키마는 [docs/configuration.md](docs/configuration.md)를 참조하세요. 별도 패널이나 슬래시 명령 없이 표준 DSH 도구 카드로 표시됩니다.

## 구성

5개의 플러그인 설정 키(`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`)는 `cordis.yml` / profile patch에서 조정할 수 있습니다. 규칙별 임계값(`NR-004`의 `maxHours`, `NR-008`의 `maxAfterAdmission`, `NR-012`의 `intervalHours`)은 `rules/nurse-record.yaml`의 `params`에서 관리합니다. 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참조하세요.

## 보안 경계, 권한 및 알려진 제한

- **권한**: 사용자가 지정한 로컬 내보내기 파일만 읽으며(`writes: []`, `network: false`, `external: []`), 외부 통신·모델 호출·디스크 쓰기를 하지 않습니다.
- **임상 및 질 관리 경계**: 인용 조항과 내보내기 데이터 간의 문언적 차이만 보고하며, 임상·간호의 적절성 판단, 간호 품질 점수표, 간호부 수동 검토를 대체하지 않습니다. 출력에는 필수 면책 문구가 포함됩니다.
- **명확한 역할 분리**: 본 플러그인은 입원 간호기록만 다룹니다. 의무기록 요약지(병안수엽) 점검은 `dsh-medrec-qc`, ICD 코딩 규칙은 `dsh-icd-rule-check`를 사용하세요.
- **입력 형식 제한**: `.docx` / `.xlsx` 바이너리 파일은 직접 파싱하지 않으므로 먼저 구조화된 JSON 또는 YAML로 변환해야 합니다.

## 호환성

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **패키지 관리자**: `pnpm@11.28.5`
- **실행 환경**: 완전 오프라인 로컬 실행(Windows / macOS / Linux)

## 확장 및 고급 사용

- **원내 평가 기한 및 작성 주기 설정**: `rules/nurse-record.yaml`을 복사한 뒤 `params`에서 `NR-008`에 `maxAfterAdmission`, `NR-012`에 `intervalHours`를 설정하고 `rulesFile`로 지정합니다.
- **병동별 규칙 필터링**: profile patch에서 `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` 또는 `disabledRules`를 지정합니다.

## FAQ

**Q: `NR-008`, `NR-011`, `NR-012`가 `skipped`로 나오는 이유는 무엇인가요?**
A: `NR-008`과 `NR-012`는 원내 정책을 설정하기 전까지 기본 임계값이 비어 있어 `skipped` 처리됩니다. `NR-011`은 특급간호(고정 간격 규정 없음)이거나 비교 가능한 `rounds` 항목이 2건 미만일 때 `skipped` 됩니다.

**Q: 파싱할 수 없는 시각 값이 있으면 연쇄적으로 기한 오류가 발생하나요?**
A: 아니요. `NR-002`가 파싱 불가 시각을 먼저 보고한 뒤 해당 기록을 후속 기한 비교에서 제외해 중복 오탐을 방지합니다.

**Q: `NR-005`는 장기 처방에도 적용되나요?**
A: 아니요. `NR-005`는 임시 처방(`temporary`)에만 적용되며 수행 후 서명 기한을 강제하지 않습니다.

## 생태계 및 상호운용성

`dsh-nurse-record-check`는 PerryLink DeepSeek Harness 플러그인 제품군의 일부이며 `dsh-medrec-qc`, `dsh-icd-rule-check`와 함께 의료문서 질 관리 도구 체인을 구성합니다. 전체 목록은 [docs/family.md](docs/family.md)에서 확인하세요.

## 개발 및 라이선스

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check`는 `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained`, `check:lockfile`을 순차 실행합니다. 자세한 내용은 [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md)를 참조하세요. 본 프로젝트는 [Apache-2.0](LICENSE) 라이선스를 따릅니다.
