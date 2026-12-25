---
name: generation
description: Ajoute une génération entière de Pokémon au mode Combat, de l'inventaire à la recette, par lots livrables seuls. À lancer sur `/generation <n>`, ou quand l'humain demande d'ajouter une génération (Hoenn, Sinnoh, « la 4G »…).
argument-hint: "<n>"
user-invocable: true
---

Routine tirée de la 2G (plan 256, faite à la main). Un lot = un passage du workflow de CLAUDE.md (dev d'un
trait, arrêt 1, `/recette`, arrêt 2) ; le plan de la génération garde l'état entre les sessions.

## Étapes

1. **Inventaire.** `pnpm generation:inventory <n> --sprites > <scratchpad>/generation-<n>.md` (le JSON complet,
   avec les ids de chaque lot sous `lots`, part dans le dossier temporaire, chemin sur stderr ; `--json <chemin>`
   pour le placer). `--sprites` interroge PMDCollab sans rien écrire. Critère : sortie 0, le nombre d'espèces est
   celui de la génération dans `reference/pokemon.json`, la section « Découpage proposé » est remplie.
2. **Plan.** `docs/plans/NNN-generation-<n>.md`, NNN = numéro suivant le plus haut de `docs/plans/`, après avoir
   vérifié que `node scripts/memory/query.mjs --open plan-NNN` ne renvoie rien. Gabarit : en-tête, « Ce que tu
   verras à l'écran », la sortie de l'étape 1 collée telle quelle, « À décider », « Critères de fin » par lot,
   « Fait ». Statut `draft`. Les questions portent sur ce que l'inventaire laisse ouvert : ordre des lots,
   capacités « à adapter » (bonheur, IV), formes à part, poids du fichier de sprites de la génération. Critère : `/relire-plan`
   passé, l'humain a répondu aux questions.
3. **Sprites.** Ajouter une entrée `{ "number": "0NNN", "name": "<id>" }` par espèce des lots A, B et E en fin
   de `scripts/sprite-config.json` (ordre du Pokédex, ids lus dans le JSON), puis `pnpm extract-sprites <ids…>`.
   Critère : l'inventaire relancé donne « extraits N / N ».
4. **Lot A, roster sans code.** Entrées `{ id }` en fin de `packages/data/src/playable/playable-pokemon.ts`
   (bloc de la génération, ordre du Pokédex, avant Dummy, ids de `lots.A`), puis `pnpm pack-sprites` et
   `pnpm data:update:skip-fetch` (noms FR/EN/ES). Corriger les tests qui comptent le roster (voir Pièges).
   Critère : l'inventaire donne « Déjà au roster » = volume A et 0 nom manquant ; `/ci-gate fast` vert ;
   recette d'un échantillon dans le sélecteur et en combat.
5. **Lot B, talents de base.** Lire `docs/abilities-system.md`, coder chaque talent de `lots.B.abilities` dans
   `ability-definitions.ts` (le jumeau de l'inventaire sert de modèle), tests de mécanique pure par
   `test-writer`, puis ajouter les espèces de `lots.B.species`. Une interprétation tactique (fuite, switch,
   allié) réécrit la description dans `description-overrides.ts` et ajoute une ligne à
   `docs/abilities-system.md`. Critère : l'inventaire donne « Talent de base non codé : 0 espèces ».
6. **Lots C à F**, un par passage, dans l'ordre choisi par l'humain. C : `move-pattern-designer` reçoit la
   table « adaptation tactique » et les jumeaux, les entrées vont dans `overrides/tactical.ts`, puis
   `test-writer` écrit un test d'intégration par capacité. D : comme B. E : espèces sous le seuil et formes, une
   décision par cas avec l'humain. F : `items/item-definitions.ts`. Critère : la ligne du lot tombe à 0 dans
   l'inventaire relancé et rien n'est marqué « non implémenté » dans le catalogue.
7. **Clore un lot.** Compléter « Fait » dans le plan (commit WIP `wip: <n>G lot X`), mettre à jour la ligne du
   roster de `.claude/rules/data.md`, puis arrêt 1 et `/recette`. Critère : l'humain a validé la recette.

## Pièges vus sur la 2G

- Un worktree n'a pas `packages/data/.cache` (gitignoré) : `data:update:skip-fetch` échoue sans lui. Le copier
  depuis le checkout principal.
- `data:update:skip-fetch` réécrit `fetchedAt` dans `reference/champions-status.json` : remettre l'ancienne
  valeur, le reste ne change pas.
- `pack-sprites` empaquette toute `sprite-config.json` : n'y mettre que des espèces extraites, et le lancer une
  seule fois par lot qui ajoute des espèces, la config complète.
- Tests qui comptent le roster : `BattleEngine.integration.test.ts` (nombre d'espèces) et `slot-state.test.ts`
  (tirage graine dans le vivier des dernières évolutions, qui change dès qu'une espèce du roster gagne une
  évolution ou une pré-évolution).
- Les sprites tiennent en un fichier `sprites-dex-<n>.bin` par dizaine de numéros de Pokédex, environ 0,035 Mo par
  espèce en WebP ; dire à l'humain le poids ajouté avant le lot A.
- Le tri de l'inventaire est un premier tri par gabarit de description : un jumeau peut être faux, une capacité
  « nouvelle » peut s'exprimer avec des briques existantes. Le confirmer au cadrage de chaque lot.
- La référence date les objets de Gen 2 et 3 en 3, ceux de Gen 9 en 0 : le script en tient compte.
