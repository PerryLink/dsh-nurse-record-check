# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Eixo 1 Isolamento: Plugin Local-Only (zero tráfego externo do plugin) · Eixo 2 Limite E2E: `Egress: Unknown (Host-Managed)` (não garante `E2E-Airgapped`, depende do endpoint do modelo no host)

## Visão geral

`dsh-nurse-record-check` é um plugin local, offline e somente leitura para DeepSeek Harness (DSH) voltado a departamentos de enfermagem e chefias de enfermaria. Ele lê uma exportação estruturada de uma internação (`records`, `orders`, `assessments` e `episode` em JSON ou YAML) e avalia as regras `NR-001` a `NR-012` em `rules/nurse-record.yaml` — cobrindo assinaturas e identificadores, formato de 24 horas, precisão por minuto e prazo de 6 horas em registros de reanimação, assinaturas de execução/cancelamento de prescrições temporárias, formulários de risco de queda e lesão por pressão e intervalos de rondas por nível de cuidado — gerando uma lista revisável com citações normativas.

![Cartão de ferramenta dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Início rápido

1. Instale e ative o plugin no DSH:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Execute o exemplo incluído (`samples/quickstart/input/NR-001-unsafe.yaml`) no chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproduzir o resultado esperado offline no diretório do repositório:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Resumo esperado: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (saída completa em `samples/quickstart/expected/result.json`).

![Captura de início rápido](docs/assets/quickstart.png)

## Recursos principais

- **12 regras em quatro fluxos de enfermagem (`NR-001`–`NR-012`)**: Verifica assinaturas e IDs rastreáveis (`NR-001`), análise de data/hora em 24 horas (`NR-002`), precisão ao minuto e janela de 6 horas em reanimação (`NR-003`, `NR-004`), execução/cancelamento e ordem cronológica de prescrições temporárias (`NR-005`–`NR-007`), formulários de avaliação de risco (`NR-009`), cronologia evento-registro (`NR-010`) e intervalos de rondas (`NR-011`).
- **Sem limiares institucionais inventados (`NR-008`, `NR-012`)**: O prazo da avaliação inicial de enfermagem (`maxAfterAdmission`) e a frequência de registro (`intervalHours`) vêm vazios por padrão e entram em `skipped` até configuração pelo hospital, evitando aplicar incorretamente o prazo médico de 24 horas de admissão.
- **Base de citações literais de 8 normas públicas**: Fundamentada em 8 documentos públicos incluindo `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` e `WS/T 431—2023`, com validação literal e teto de severidade no carregamento.
- **Núcleo em função pura**: `src/check.ts` não executa E/S, leitura de relógio nem chamadas de modelo, assegurando resultados reproduzíveis e `warnings` de análise.
- **Execução somente leitura sem efeitos colaterais**: Sem rede, sem alterar arquivos de origem e sem gravar cópias em disco.

## Como funciona

![Diagrama de fluxo dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

O plugin registra uma única ferramenta, `nurse_record_check`. Ela lê uma exportação JSON ou YAML (`records`, `orders`, `assessments`, `episode`), avalia as 12 regras de `rules/nurse-record.yaml` e retorna `issues` estruturados (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), itens `skipped` com justificativa e `warnings`.

## Comandos, ferramentas e interface

| Ferramenta | Finalidade | Parâmetros principais |
|---|---|---|
| `nurse_record_check` | Executa `NR-001`–`NR-012` em registros, prescrições e avaliações de enfermagem | `file`, `material` |

Veja [docs/configuration.md](docs/configuration.md) para todas as chaves, a tabela das 12 regras, as 8 normas citadas e o esquema de entrada. Os resultados aparecem nos cartões padrão de ferramentas do DSH.

## Configuração

Todas as 5 chaves do plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) podem ser ajustadas em `cordis.yml` / profile patches. Limiares por regra (`maxHours` da `NR-004`, `maxAfterAdmission` da `NR-008`, `intervalHours` da `NR-012`) ficam em `params` dentro de `rules/nurse-record.yaml`. Consulte [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Lê apenas exportações locais indicadas pelo usuário (`writes: []`, `network: false`, `external: []`). Sem chamadas de rede, modelos ou gravação em disco.
- **Limite clínico e de qualidade**: Relata apenas discrepâncias literais frente às cláusulas citadas; não avalia conduta clínica, não é placar de qualidade de enfermagem e não substitui a revisão manual. A saída inclui aviso legal obrigatório.
- **Separação de escopo**: Cobre apenas registros de enfermagem hospitalar; use `dsh-medrec-qc` para folhas de rosto de prontuário e `dsh-icd-rule-check` para regras de codificação CID/ICD.
- **Limite de formato**: Não analisa diretamente arquivos binários `.docx` ou `.xlsx`; converta antes para JSON ou YAML estruturado.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Gerenciador de pacotes**: `pnpm@11.28.5`
- **Execução**: Local e totalmente offline em Windows / macOS / Linux

## Extensões e uso avançado

- **Configurar políticas do hospital**: Copie `rules/nurse-record.yaml`, defina `maxAfterAdmission` para `NR-008` e `intervalHours` para `NR-012` em `params` e aponte `rulesFile` para o arquivo atualizado.
- **Subconjuntos de regras**: Use `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` ou `disabledRules` no profile patch para personalizar a verificação por setor.

## FAQ

**P: Por que `NR-008`, `NR-011` ou `NR-012` aparecem em `skipped`?**
R: `NR-008` e `NR-012` vêm sem limiar até serem configurados pelo hospital; `NR-011` ignora cuidados especiais (sem intervalo fixo) ou registros com menos de duas entradas em `rounds`.

**P: Um timestamp inválido gera erros de prazo em cascata?**
R: Não. `NR-002` sinaliza o valor inválido e exclui esse registro das comparações de prazo seguintes para evitar ruído duplicado.

**P: `NR-005` se aplica a prescrições de longo prazo?**
R: Não. `NR-005` verifica apenas prescrições temporárias (`temporary`) e não impõe janela de assinatura após a execução.

## Ecossistema e interoperabilidade

`dsh-nurse-record-check` integra a família de plugins PerryLink para DeepSeek Harness e trabalha em conjunto com `dsh-medrec-qc` e `dsh-icd-rule-check` no controle de documentação médica. Catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` executa `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` e `check:lockfile`. Consulte [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) e [SECURITY.md](SECURITY.md). Licenciado sob [Apache-2.0](LICENSE).
