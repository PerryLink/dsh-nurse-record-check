# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Eje 1 Aislamiento: Plugin Local-Only (cero tráfico externo del complemento) · Eje 2 Límite E2E: `Egress: Unknown (Host-Managed)` (no garantiza `E2E-Airgapped`, depende del punto final del modelo en el host)

## Descripción general

`dsh-nurse-record-check` es un complemento local, sin conexión y de solo lectura de DeepSeek Harness (DSH) para departamentos de enfermería y jefaturas de unidad. Lee una exportación estructurada de un episodio hospitalario (`records`, `orders`, `assessments` y `episode` en JSON o YAML) y evalúa las reglas `NR-001` a `NR-012` en `rules/nurse-record.yaml` sobre firmas e identificadores, formato horario de 24 horas, precisión al minuto y plazo de 6 horas en registros de reanimación, firmas de ejecución y cancelación de órdenes temporales, conservación de evaluaciones de riesgo de caídas y lesiones por presión, e intervalos de rondas por nivel de cuidado, generando una lista revisable con citas normativas.

![Tarjeta de herramienta de dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Inicio rápido

1. Instala y activa el complemento en DSH:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Ejecuta la muestra incluida (`samples/quickstart/input/NR-001-unsafe.yaml`) en el chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproducir el resultado esperado sin conexión desde el repositorio local:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Resumen esperado: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (salida completa en `samples/quickstart/expected/result.json`).

![Captura de inicio rápido](docs/assets/quickstart.png)

## Capacidades principales

- **12 reglas sobre cuatro flujos de enfermería (`NR-001`–`NR-012`)**: Verifica firmas e IDs trazables (`NR-001`), análisis de fechas/horas en formato 24 h (`NR-002`), precisión al minuto y ventana de 6 horas en reanimación (`NR-003`, `NR-004`), ejecución/cancelación y secuencia de órdenes temporales (`NR-005`–`NR-007`), evaluaciones de riesgo (`NR-009`), cronología evento-registro (`NR-010`) e intervalos de rondas (`NR-011`).
- **Sin umbrales institucionales inventados (`NR-008`, `NR-012`)**: El plazo de evaluación inicial de enfermería (`maxAfterAdmission`) y la frecuencia de registro (`intervalHours`) vienen vacíos por defecto y pasan a `skipped` hasta que el hospital los configure, evitando aplicar erróneamente el plazo médico de 24 horas de ingreso.
- **Base de citas literales de 8 normas públicas**: Basada en 8 documentos públicos incluidos `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` y `WS/T 431—2023`, con validación de citas literales y límites de severidad al cargar.
- **Núcleo de función pura**: `src/check.ts` no realiza E/S, lecturas de reloj ni llamadas a modelos, garantizando resultados reproducibles junto con `warnings` de análisis.
- **Ejecución de solo lectura sin efectos secundarios**: Sin red, sin modificar archivos origen y sin escribir copias en disco.

## Cómo funciona

![Diagrama de flujo de dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

El complemento registra una sola herramienta, `nurse_record_check`. Lee una exportación JSON o YAML (`records`, `orders`, `assessments`, `episode`), ejecuta las 12 reglas de `rules/nurse-record.yaml` y devuelve `issues` estructurados (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), elementos `skipped` con motivo y `warnings`.

## Comandos, herramientas e interfaz

| Herramienta | Propósito | Parámetros clave |
|---|---|---|
| `nurse_record_check` | Ejecuta `NR-001`–`NR-012` sobre registros, órdenes y evaluaciones de enfermería | `file`, `material` |

Consulta [docs/configuration.md](docs/configuration.md) para ver todas las claves, la tabla de 12 reglas, los 8 estándares citados y el esquema de entrada. Se presenta mediante tarjetas estándar de herramientas DSH.

## Configuración

Las 5 claves del complemento (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) se configuran en `cordis.yml` o profile patches. Los umbrales por regla (`maxHours` de `NR-004`, `maxAfterAdmission` de `NR-008`, `intervalHours` de `NR-012`) se mantienen en `params` dentro de `rules/nurse-record.yaml`. Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Solo lee archivos locales indicados por el usuario (`writes: []`, `network: false`, `external: []`). No accede a la red ni escribe en disco.
- **Límite clínico y de calidad**: Señala únicamente discrepancias literales frente a las cláusulas citadas; no evalúa idoneidad clínica, no es una tarjeta de puntuación ni sustituye la revisión manual de enfermería. La salida incluye un aviso obligatorio.
- **Separación de alcance**: Cubre solo registros de enfermería hospitalaria; usa `dsh-medrec-qc` para portadas de historia clínica y `dsh-icd-rule-check` para reglas de codificación ICD.
- **Límite de formato**: No analiza archivos binarios `.docx` ni `.xlsx` directamente; convierte primero a JSON o YAML estructurado.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Gestor de paquetes**: `pnpm@11.28.5`
- **Entorno**: Ejecución local completamente sin conexión en Windows / macOS / Linux

## Extensiones y uso avanzado

- **Configurar políticas del hospital**: Copia `rules/nurse-record.yaml`, define `maxAfterAdmission` para `NR-008` e `intervalHours` para `NR-012` en `params`, y apúntalo mediante `rulesFile`.
- **Subconjuntos de reglas**: Usa `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` o `disabledRules` en tu profile patch para adaptar la revisión por unidad.

## Preguntas frecuentes

**P: ¿Por qué aparecen `NR-008`, `NR-011` o `NR-012` en `skipped`?**
R: `NR-008` y `NR-012` vienen sin umbral hasta que el hospital los configure; `NR-011` omite cuidados especiales (sin intervalo fijo) o conjuntos con menos de dos registros en `rounds`.

**P: ¿Una marca temporal no analizable provoca errores de plazo en cascada?**
R: No. `NR-002` marca el valor no analizable y excluye ese registro de las comparaciones de plazo posteriores para evitar ruido duplicado.

**P: ¿`NR-005` aplica a órdenes a largo plazo?**
R: No. `NR-005` solo comprueba órdenes temporales (`temporary`) y no impone una ventana de firma posterior a la ejecución.

## Ecosistema e interoperabilidad

`dsh-nurse-record-check` forma parte de la familia de complementos PerryLink para DeepSeek Harness y se complementa con `dsh-medrec-qc` y `dsh-icd-rule-check` en flujos de control de documentación clínica. Catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` ejecuta `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` y `check:lockfile`. Consulta [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) y [SECURITY.md](SECURITY.md). Bajo licencia [Apache-2.0](LICENSE).
