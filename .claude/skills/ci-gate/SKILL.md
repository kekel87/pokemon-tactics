---
name: ci-gate
description: Run le gate CI local (lint, typecheck, build, tests, tests:integration). BLOQUANT avant commit. Fail-fast avec hint de fix.
argument-hint: "[fast|full|slow]"
user-invocable: true
context: fork
agent: general-purpose
---

Tu exécutes le gate CI local du projet (sortie verbeuse confinée ici — seul ton rapport final remonte dans la conversation).

## Pourquoi `audit:flow` est en tête

Il vérifie que la configuration du flux (agents, skills, règles) colle au dépôt : aucun ordre d'écrire dans un
fichier versé au graphe, aucun renvoi vers un chemin inexistant, aucun agent qui parle du graphe sans savoir
l'interroger. Une seconde, pour ce qu'une revue à l'œil rate.

## Exécution

Lance (tier passé en argument, défaut `full`) :

```bash
bash .claude/skills/ci-gate/run.sh ${ARGUMENTS:-full}
```

Tiers :

| Tier | Contenu | Budget |
|---|---|---|
| `fast` | **audit:flow** → audit:core → lint:fix → typecheck → test → test:integration, **avec le tour des écrans lancé en parallèle** (`e2e/tests/smoke`) | **boucle d'itération** |
| `full` | + build + test:scenario + **e2e `affected --since-main`** (niveau choisi d'après le diff du LOT : L1 smoke / L2 affected / L3 full). L'étape `test` y devient **`test:coverage`** : mêmes tests unitaires, plus le seuil de non-recul du core (+2 s) | point de contrôle |
| `slow` | + test:all (scenario) + **e2e complet** | filet pré-release |

`fast` superpose le tour des écrans aux vérifications statiques : le tour attend un navigateur
pendant que lint/typecheck/vitest prennent des cœurs, donc les deux attentes se recouvrent au lieu
de s'additionner. Un échec du tour arrête le gate comme n'importe quelle étape.

`affected` route par **famille de code → famille de specs** ; le tour des écrans est toujours joint, et une
famille qui ne résout aucun spec lance la suite entière (logique couverte par `scripts/e2e-affected.test.ts`).

🔴 `full` passe `--since-main` : au moment du gate, le commit WIP contient déjà le lot, et un sélecteur cadré sur
`HEAD` ne verrait presque rien. Ne le retire pas.

`pnpm lint:fix` peut modifier des fichiers (autofix Biome) — c'est attendu, ne les revert pas.

## Ressources machine

L'humain travaille et joue sur cette machine pendant le gate. Un run long se lance **en tâche de fond** pour
pouvoir être arrêté ; `PT_FULL_SPEED=1` seulement s'il l'a demandé. Plafond et détails : `scripts/with-cpu-cap.sh`,
`.claude/rules/e2e.md` § Ressources machine.

## Rapport final — format STRICT

Ton dernier message est le seul contenu visible par l'appelant. Il contient, dans cet ordre :

1. **Sur succès** : la ligne `CI VERDICT: pass — <tier>` et rien d'autre d'essentiel (1 ligne de durée OK).
2. **Sur échec** :
   - La ligne `CI VERDICT: fail — <step> (<tier>)`
   - L'extrait d'erreur pertinent **verbatim** (10-30 lignes max : le test cassé, l'erreur tsc, la règle Biome) — pas le log entier.
   - Le hint de fix imprimé par le script.
   - La ligne suggestion copy-paste : `/goal /ci-gate passes (CI VERDICT: pass), or stop after 15 turns`

Pas de retry, pas de fix toi-même : tu rapportes, l'appelant décide. Verdict `fail` → l'appelant **stoppe la chaîne** (pas de `/commit`).
