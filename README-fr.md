# dsh-nurse-record-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Axe 1 Isolation : Plugin Local-Only (zéro requête réseau du plugin) · Axe 2 Frontière E2E : `Egress: Unknown (Host-Managed)` (ne garantit pas `E2E-Airgapped`, dépend du point de terminaison du modèle hôte)

## Présentation

`dsh-nurse-record-check` est un plugin DeepSeek Harness (DSH) local, hors ligne et en lecture seule destiné aux directions des soins infirmiers et cadres de santé. Il lit un export structuré d'un séjour hospitalier (`records`, `orders`, `assessments` et `episode` en JSON ou YAML) et évalue les règles `NR-001` à `NR-012` de `rules/nurse-record.yaml` : signatures et identifiants infirmiers, horodatage 24 heures, précision à la minute et délai de 6 heures pour les dossiers de réanimation, signatures d'exécution/annulation des prescriptions temporaires, conservation des grilles de risque de chute et d'escarre, et intervalles de rondes selon le niveau de soins, en produisant une liste d'écarts révisables avec citations réglementaires.

![Carte outil dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-tool-card-2026-12-14.png)

## Démarrage rapide

1. Installez et activez le plugin dans DSH :

```bash
dsh plugin --profile <name> add dsh-nurse-record-check
```

2. Exécutez l'exemple inclus (`samples/quickstart/input/NR-001-unsafe.yaml`) dans le chat :

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. Pour reproduire le résultat attendu hors ligne depuis le dépôt local :

```bash
pnpm run build && node samples/quickstart/run.mjs --check
```

Résumé attendu : `nurse_record_check: 3 issue(s) — error 1, warn 2, info 0`, `skipped: 9` (sortie complète dans `samples/quickstart/expected/result.json`).

![Capture de démarrage rapide](docs/assets/quickstart.png)

## Fonctionnalités principales

- **12 règles sur quatre flux infirmiers (`NR-001`–`NR-012`)** : Contrôle les signatures et identifiants (`NR-001`), l'analyse horaire 24 h (`NR-002`), la précision à la minute et la fenêtre de 6 h en réanimation (`NR-003`, `NR-004`), les signatures et la chronologie des prescriptions temporaires (`NR-005`–`NR-007`), les évaluations de risque (`NR-009`), la chronologie événement-saisie (`NR-010`) et les intervalles de rondes (`NR-011`).
- **Aucun seuil hospitalier inventé (`NR-008`, `NR-012`)** : Le délai d'évaluation infirmière initiale (`maxAfterAdmission`) et la fréquence de rédaction (`intervalHours`) restent vides par défaut (`skipped`) jusqu'à configuration par l'établissement, évitant d'appliquer à tort le délai médical de 24 h d'admission.
- **Base de citations textuelles sur 8 textes publics** : Fondée sur 8 documents officiels dont `卫医政发〔2010〕11号`, `国卫办医发〔2017〕8号`, `国卫医发〔2018〕8号` et `WS/T 431—2023`, avec vérification des extraits exacts et plafonnement de sévérité au chargement.
- **Cœur en fonction pure** : `src/check.ts` n'effectue aucune E/S, lecture d'horloge ni appel de modèle, assurant une reproductibilité totale ainsi que des `warnings` d'analyse.
- **Lecture seule sans effet de bord** : Aucun accès réseau, aucune modification des fichiers sources, aucune écriture sur disque.

## Fonctionnement

![Diagramme de flux dsh-nurse-record-check](docs/assets/dsh-nurse-record-check-flow-v5-light.svg)

Le plugin enregistre un outil unique, `nurse_record_check`. Il charge un export JSON ou YAML (`records`, `orders`, `assessments`, `episode`), évalue les 12 règles de `rules/nurse-record.yaml` et renvoie des `issues` structurées (`ruleId`, `severity`, `locator`, `found`, `expected`, `basis`), les règles `skipped` motivées et les `warnings`.

## Commandes, outils et interface

| Outil | Rôle | Paramètres clés |
|---|---|---|
| `nurse_record_check` | Exécute `NR-001`–`NR-012` sur les dossiers, prescriptions et évaluations infirmiers | `file`, `material` |

Consultez [docs/configuration.md](docs/configuration.md) pour les clés de configuration, le tableau des 12 règles, les 8 textes cités et le schéma d'entrée. Le rendu passe par les cartes d'outils DSH standard.

## Configuration

Les 5 clés du plugin (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) se règlent dans `cordis.yml` / profile patches. Les seuils par règle (`maxHours` de `NR-004`, `maxAfterAdmission` de `NR-008`, `intervalHours` de `NR-012`) se gèrent dans `params` de `rules/nurse-record.yaml`. Voir [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **Permissions** : Lecture seule des fichiers locaux fournis par l'utilisateur (`writes: []`, `network: false`, `external: []`). Aucun réseau, modèle ou écriture disque.
- **Limite clinique et qualité** : Signale uniquement les écarts littéraux par rapport aux clauses citées ; ne juge pas la pertinence des soins, ne sert pas de grille de notation et ne remplace pas la revue humaine. Un avertissement obligatoire accompagne la sortie.
- **Périmètre distinct** : Couvre uniquement les dossiers infirmiers d'hospitalisation ; utilisez `dsh-medrec-qc` pour les pages de garde de dossier médical et `dsh-icd-rule-check` pour les règles de codage CIM/ICD.
- **Format d'entrée** : Les fichiers binaires `.docx` et `.xlsx` ne sont pas lus directement ; convertissez-les d'abord en JSON ou YAML structuré.

## Compatibilité

- **DeepSeek Harness** : `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js** : `^24.22.3 || >=26.13.1`
- **Gestionnaire de paquets** : `pnpm@11.28.5`
- **Exécution** : Locale et 100 % hors ligne sur Windows / macOS / Linux

## Extensions et usage avancé

- **Configurer les politiques hospitalières** : Copiez `rules/nurse-record.yaml`, renseignez `maxAfterAdmission` pour `NR-008` et `intervalHours` pour `NR-012` dans `params`, puis référencez le fichier via `rulesFile`.
- **Sous-ensembles de règles** : Utilisez `onlyRules: [NR-001, NR-002, NR-003, NR-004, NR-005]` ou `disabledRules` dans votre profile patch pour adapter les contrôles par service.

## FAQ

**Q : Pourquoi `NR-008`, `NR-011` ou `NR-012` apparaissent-ils dans `skipped` ?**
R : `NR-008` et `NR-012` sont livrés sans seuil par défaut tant que l'hôpital ne les configure pas ; `NR-011` ignore les soins de niveau spécial (sans intervalle fixe) ou les jeux contenant moins de deux entrées `rounds`.

**Q : Un horodatage illisible déclenche-t-il des erreurs de délai en cascade ?**
R : Non. `NR-002` signale la valeur illisible et exclut cet enregistrement des contrôles de délais ultérieurs afin d'éviter les doublons.

**Q : `NR-005` s'applique-t-elle aux prescriptions de longue durée ?**
R : Non. `NR-005` vise uniquement les prescriptions temporaires (`temporary`) et n'impose pas de délai de signature après exécution.

## Écosystème et interopérabilité

`dsh-nurse-record-check` fait partie de la famille de plugins PerryLink DeepSeek Harness et s'associe à `dsh-medrec-qc` et `dsh-icd-rule-check` pour le contrôle qualité de la documentation médicale. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` exécute `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` et `check:lockfile`. Voir [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) et [SECURITY.md](SECURITY.md). Publié sous licence [Apache-2.0](LICENSE).
