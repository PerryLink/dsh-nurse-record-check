# dsh-nurse-record-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Plugin local offline somente leitura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **6,847** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-nurse-record-check); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Visão geral

`dsh-nurse-record-check` é um plugin local, offline e somente leitura para DeepSeek Harness (DSH) voltado a departamentos de enfermagem e enfermeiras-chefes. Ele lê uma exportação estruturada de enfermagem hospitalar (`records`, `orders`, `assessments` e `episode` em JSON ou YAML) e avalia as regras `NR-001` a `NR-012` em `rules/nurse-record.yaml`, cobrindo assinaturas e IDs de enfermagem, análise de timestamps de 24 horas, tempos de reanimação/resgate ao minuto e limite de 6 horas pós-resgate, assinaturas de execução e cancelamento de prescrições temporárias, retenção de avaliações de risco de queda/lesão por pressão e intervalos de ronda por nível de cuidado.

![dsh-nurse-record-check tool card screenshot](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Início rápido

1. Instale e habilite o plugin no DSH:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Execute o exemplo incluído (`samples/quickstart/input/NR-001-unsafe.yaml`) no chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproduzir a saída esperada offline a partir do diretório do repositório:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Resumo esperado: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (saída completa em `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Principais recursos

- **12 regras em quatro fluxos de dados de enfermagem (`NR-001`–`NR-012`)**: Verifica IDs/timestamps rastreáveis (`NR-001`), análise de data/hora de 24 horas (`NR-002`), tempos de resgate ao minuto e janela documental de 6 horas (`NR-003`, `NR-004`), assinaturas e ordenação de execução/cancelamento de ordens temporárias (`NR-005`–`NR-007`), avaliações de risco de queda/lesão por pressão (`NR-009`), cronologia evento-antes-do-registro (`NR-010`) e intervalos de ronda por nível de cuidado (`NR-011`).
- **Sem limites institucionais inventados (`NR-008`, `NR-012`)**: Prazo de avaliação inicial (`maxAfterAdmission`) e cadência de registro (`intervalHours`) vêm sem definição e aparecem em `skipped` até configuração pelo hospital, evitando aplicar indevidamente prazos médicos.
- **Base de citações literais de 8 documentos**: Fundamentada em normas NHC/MOH incluindo `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` e `WS/T 431—2023`, com aplicação de trechos literais e tetos de severidade no carregamento.
- **Núcleo de verificação de função pura**: `src/check.ts` realiza zero E/S, leituras de relógio ou chamadas de modelo, garantindo saída reproduzível junto aos `warnings` de análise.
- **Zero efeitos colaterais**: Totalmente offline e somente leitura; exportações originais nunca são modificadas.

## Como funciona

![dsh-nurse-record-check workflow diagram](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

O plugin registra uma única ferramenta, `nurse_record_check`. Carrega uma exportação de enfermagem em JSON ou YAML (`records`, `orders`, `assessments`, `episode`), avalia todas as 12 regras em `rules/nurse-record.yaml` e retorna `issues` estruturados (com `ruleId`, `severity`, `locator`, `found`, `expected` e `basis`), itens `skipped` com motivos e `warnings` de análise.

## Comandos, ferramentas e UI

| Ferramenta | Finalidade | Parâmetros principais |
|---|---|---|
| `nurse_record_check` | Executar verificações `NR-001`–`NR-012` em registros, ordens e avaliações de enfermagem | `file`, `material` |

Consulte [docs/configuration.md](docs/configuration.md) para todas as chaves do plugin, a tabela de 12 regras, os 8 padrões citados e o esquema YAML completo. O plugin renderiza pelos cartões padrão do DSH sem adicionar painéis UI ou comandos slash personalizados.

## Configuração

Todas as 5 chaves do plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) podem ser configuradas em `cordis.yml` / patches de perfil. Limites por regra (`maxHours` de `NR-004`, `maxAfterAdmission` de `NR-008`, `intervalHours` de `NR-012`) ficam em `rules/nurse-record.yaml` sob `params`. Veja [docs/configuration.md](docs/configuration.md) para detalhes completos.

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Lê apenas exportações locais especificadas pelo usuário (`writes: []`, `network: false`, `external: []`). Não faz requisições de rede, não chama modelos e não grava nada em disco.
- **Limite clínico e de QC**: Aponta apenas divergências literais frente às cláusulas citadas; não julga adequação clínica, não atua como placar de enfermagem nem substitui revisão do departamento. A saída passa por guarda de redação com aviso obrigatório.
- **Separação clara de escopo**: Cobre apenas registros de enfermagem hospitalar; use [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) para folhas de rosto de prontuário e [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para regras de codificação ICD.
- **Limite de formato de entrada**: Arquivos binários `.docx` e `.xlsx` não são analisados diretamente; exporte primeiro para JSON ou YAML estruturado.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **Gerenciador de pacotes**: `pnpm@11.7.0`
- **Runtime**: Execução local totalmente offline em Windows, macOS e Linux

## Extensões e uso avançado

- **Configurar políticas hospitalares de avaliação e registro**: Copie `rules/nurse-record.yaml`, defina `maxAfterAdmission` para `NR-008` e `intervalHours` para `NR-012`, e aponte `rulesFile` para o arquivo atualizado.
- **Subconjuntos focados de regras**: Use `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` ou `disabledRules` no patch de perfil para adaptar verificações por ala.

## Perguntas frequentes

**P: Por que `NR-008`, `NR-011` ou `NR-012` aparecem em `skipped`?**
R: `NR-008` e `NR-012` vêm com limites vazios até configuração pelo hospital; `NR-011` omite cuidados especiais (sem intervalo fixo no guia) ou conjuntos com menos de duas entradas `rounds`.

**P: Um timestamp não analisável causa erros de prazo em cascata?**
R: Não. `NR-002` sinaliza o valor não analisável e exclui esse registro das comparações temporais seguintes para evitar ruído duplicado.

**P: `NR-005` se aplica a prescrições de longo prazo?**
R: Não. `NR-005` verifica apenas ordens `temporary` e não impõe janela de assinatura pós-execução.

## Ecossistema e interoperabilidade

`dsh-nurse-record-check` faz parte da família de plugins DeepSeek Harness de PerryLink (99 plugins Apache-2.0) e combina com [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) e [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para controle de qualidade documental hospitalar. Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` executa `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` e `check:lockfile`. Veja [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) e [SECURITY.md](SECURITY.md) para mais detalhes. Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
