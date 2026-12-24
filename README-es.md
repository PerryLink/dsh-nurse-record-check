# dsh-nurse-record-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Complemento local sin conexión de solo lectura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **6,847** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-nurse-record-check); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Descripción general

`dsh-nurse-record-check` es un complemento local, sin conexión y de solo lectura para DeepSeek Harness (DSH) dirigido a departamentos de enfermería y jefas de enfermería. Lee una exportación estructurada de enfermería hospitalaria (`records`, `orders`, `assessments` y `episode` en JSON o YAML) y evalúa las reglas `NR-001` a `NR-012` de `rules/nurse-record.yaml`, cubriendo firmas e IDs de enfermería, análisis de marcas de tiempo de 24 horas, tiempos de rescate al minuto y límite documental de 6 horas tras el rescate, firmas de ejecución y cancelación de órdenes temporales, registro de evaluaciones de riesgo de caídas/úlceras por presión e intervalos de ronda según nivel de cuidado.

![dsh-nurse-record-check tool card screenshot](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Inicio rápido

1. Instala y habilita el complemento en DSH:

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Ejecuta el ejemplo incluido (`samples/quickstart/input/NR-001-unsafe.yaml`) en el chat:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Para reproducir la salida esperada sin conexión desde el directorio del repositorio:

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Resumen esperado: `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (salida completa en `samples/quickstart/expected/result.json`).

![Quickstart screenshot](docs/assets/quickstart.png)

## Capacidades principales

- **12 reglas en cuatro flujos de datos de enfermería (`NR-001`–`NR-012`)**: Comprueba IDs/marcas de tiempo trazables (`NR-001`), análisis de fecha/hora de 24 horas (`NR-002`), tiempos de rescate al minuto y ventana documental de 6 horas (`NR-003`, `NR-004`), firmas y orden de ejecución/cancelación de órdenes temporales (`NR-005`–`NR-007`), evaluaciones de riesgo de caídas/úlceras por presión (`NR-009`), cronología evento-antes-que-registro (`NR-010`) e intervalos de ronda por nivel de cuidado (`NR-011`).
- **Sin umbrales institucionales inventados (`NR-008`, `NR-012`)**: El plazo de evaluación inicial (`maxAfterAdmission`) y la cadencia de registro (`intervalHours`) vienen sin configurar y se informan en `skipped` hasta que el hospital los defina, evitando aplicar erróneamente plazos médicos.
- **Base de citas literales de 8 documentos**: Respaldada por normativas NHC/MOH como `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` y `WS/T 431—2023`, con verificación de extractos literales y topes de severidad al cargar.
- **Núcleo de comprobación de función pura**: `src/check.ts` no realiza E/S, lecturas de reloj ni llamadas a modelos, garantizando salidas reproducibles junto con `warnings` de análisis.
- **Cero efectos secundarios**: Completamente sin conexión y de solo lectura; las exportaciones fuente nunca se modifican.

## Cómo funciona

![dsh-nurse-record-check workflow diagram](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

El complemento registra una única herramienta, `nurse_record_check`. Carga una exportación hospitalaria de enfermería en JSON o YAML (`records`, `orders`, `assessments`, `episode`), evalúa las 12 reglas de `rules/nurse-record.yaml` y devuelve `issues` estructurados (con `ruleId`, `severity`, `locator`, `found`, `expected` y `basis`), elementos `skipped` con motivos y `warnings` de análisis.

## Comandos, herramientas e interfaz

| Herramienta | Propósito | Parámetros clave |
|---|---|---|
| `nurse_record_check` | Ejecutar comprobaciones `NR-001`–`NR-012` en registros, órdenes y evaluaciones de enfermería | `file`, `material` |

Consulta [docs/configuration.md](docs/configuration.md) para todas las claves del complemento, la tabla de 12 reglas, los 8 estándares citados y el esquema YAML completo. El complemento se muestra mediante tarjetas de herramienta estándar de DSH sin paneles UI ni comandos de barra personalizados.

## Configuración

Las 5 claves de complemento (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) pueden configurarse en `cordis.yml` / parches de perfil. Los umbrales por regla (`maxHours` de `NR-004`, `maxAfterAdmission` de `NR-008`, `intervalHours` de `NR-012`) se almacenan en `rules/nurse-record.yaml` bajo `params`. Consulta [docs/configuration.md](docs/configuration.md) para más detalles.

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Lee únicamente exportaciones locales indicadas por el usuario (`writes: []`, `network: false`, `external: []`). No realiza solicitudes de red, no llama a modelos y no escribe nada en disco.
- **Límite clínico y de control de calidad**: Solo muestra discrepancias literales frente a cláusulas citadas; no juzga la idoneidad clínica, no actúa como cuadro de mando de enfermería ni sustituye la revisión del departamento. La salida pasa por un filtro de redacción con aviso legal obligatorio.
- **Separación clara de alcance**: Cubre solo registros de enfermería hospitalaria; usa [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) para portadas de historia clínica y [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para reglas de codificación ICD.
- **Límite de formato de entrada**: Los archivos binarios `.docx` y `.xlsx` no se analizan directamente; exporta primero a JSON o YAML estructurado.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **Gestor de paquetes**: `pnpm@11.7.0`
- **Entorno de ejecución**: Ejecución local completamente sin conexión en Windows, macOS y Linux

## Extensiones y uso avanzado

- **Configurar políticas de evaluación y registro del hospital**: Copia `rules/nurse-record.yaml`, fija `maxAfterAdmission` para `NR-008` e `intervalHours` para `NR-012`, y apunta `rulesFile` al archivo actualizado.
- **Subconjuntos de reglas enfocados**: Usa `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` o `disabledRules` en tu parche de perfil para adaptar las comprobaciones por planta.

## Preguntas frecuentes

**P: ¿Por qué `NR-008`, `NR-011` o `NR-012` aparecen en `skipped`?**
R: `NR-008` y `NR-012` vienen con umbrales vacíos hasta que el hospital los configure; `NR-011` omite cuidados especiales (sin intervalo fijo en la guía) o conjuntos con menos de dos entradas `rounds`.

**P: ¿Una marca de tiempo no analizable provoca errores de plazo en cascada?**
R: No. `NR-002` señala el valor no analizable y excluye ese registro de las comparaciones temporales posteriores para evitar ruido duplicado.

**P: ¿`NR-005` se aplica a órdenes a largo plazo?**
R: No. `NR-005` solo comprueba órdenes `temporary` y no impone una ventana de firma posterior a la ejecución.

## Ecosistema e interoperabilidad

`dsh-nurse-record-check` forma parte de la familia de complementos DeepSeek Harness de PerryLink (99 complementos Apache-2.0) y se combina con [dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc) y [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) para el control de calidad documental hospitalario. Consulta el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` ejecuta `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` y `check:lockfile`. Consulta [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) y [SECURITY.md](SECURITY.md) para más detalles. Licencia [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
