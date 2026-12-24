# OP Sets — curated competitive sets

Les sets que le bouton « Aléatoire » donne aux Pokémon, et que l'éditeur d'équipe propose. Le tirage ne prend
que des Pokémon au dernier stade d'évolution qui ont au moins un set ici : les générations 1 à 9 sont
couvertes, formes régionales comprises. Une espèce sans set n'est pas une erreur, elle ne sort simplement pas au
hasard : c'est voulu pour celles dont l'évolution existe mais n'est pas encore jouable (liste au plan 324).

## Fichier

`op-sets.json` — data brute curée. **Ne pas éditer le `reference/*.json`** : c'est ici qu'on stocke les sets pratiqués IRL.

## Schema

Voir le plan 82 (graphe de mémoire, entité `plan-082`) — `OpSetEntry`.

Champs :
- `id` (kebab-case, unique, convention `{pokemonId}-{role}`)
- `pokemonId` (kebab-case, doit exister dans roster)
- `name` (libellé humain)
- `role?` (une valeur de `OpSetRole`, `src/op-sets/load-op-sets.ts`)
- `ability` (Showdown kebab-case)
- `heldItemId?` (Showdown kebab-case, `null` = pas d'item)
- `nature` (Showdown lowercase, ex: `timid`, `adamant`)
- `moveIds` (kebab-case, 1-4 moves)
- `statSpread` (Partial<Record<HP/Atk/Def/SpA/SpD/Spe, number>> en SP — total ≤66, max 32/stat)
- `gender?` (`male` | `female` | `genderless` | `null`)
- `source` (`smogon` | `coupcritique` | `custom`)
- `sourceUrl?`
- `notes?`

## Sourcing — conventions

Ordre : Pokémon Champions, puis Smogon de la génération la plus récente où l'espèce a un set, puis `custom`.

### Smogon (anglais)
- Jeu de données public : `https://pkmn.github.io/smogon/data/sets/{champions,gen9,gen8…}.json`. Les pages
  `https://www.smogon.com/dex/…` refusent la lecture automatique : ne citer que ce qui a été lu.
- `source: "smogon"` et `sourceUrl` : les quatre capacités viennent du même set de la source. L'objet, la nature
  et la répartition peuvent changer pour notre jeu ; un objet remplacé se dit dans `notes`.
- Une capacité remplacée : `source: "custom"`, sans `sourceUrl`.
- Répartition : 252 EV valent 32 points, soit `EV / 8` arrondi, complétée à 66.

### CoupCritique (FR, communauté)
- URL : `https://coupcritique.fr/pokedex/{id}/sets`
- Sets RMT communauté, FR → conversion noms EN via i18n `data` package

### Custom (fallback)
- Quand sourcing externe vide ou incompatible roster
- Base : capacités légales pour l'espèce et codées chez nous (`getLegalMoves`)
- `source: "custom"` obligatoire, `sourceUrl` omis

## Cible volumétrie

- Un set par Pokémon au dernier stade ; un second seulement pour un rôle vraiment différent et connu.

## Conventions pour le tirage

- **Varier les objets** : un objet ne sort qu'une fois par équipe. Une espèce dont tous les objets sont déjà pris
  est écartée, donc éviter les Restes et l'Orbe Vie quand un autre objet convient.
- L'ordre des sets d'une espèce compte : le tirage garde le premier dont l'objet est libre. Un set placé après un
  objet que personne d'autre ne porte (masque, ROM) ne sort donc jamais au hasard, il sert à l'éditeur.
- Un set qui pose un piège ou monte une stat garde au moins une attaque à distance ou qui fonce : l'IA répète le
  piège et meurt sans frapper.
- Pas de Méga-Gemme, ni de capacité que l'IA ne joue presque jamais (Carapiège, Bec-Canon).
- `slot-state.test.ts` (`packages/app`) fige l'équipe d'une graine : la recaler à chaque agrandissement du vivier.
- Penser grille : portée, zone, coût de tour. `notes` dit en français l'idée du set, avec les noms officiels.

## Conventions kebab-case

Tous les IDs (move/ability/item/Pokemon) en kebab-case Showdown-réversible via `toShowdownId(kebab)` :
- `fire-blast` ↔ `fireblast`
- `heavy-duty-boots` ↔ `heavydutyboots`

## Validation

`src/op-sets/op-sets-legality.test.ts` refuse tout set illégal : espèce jouable, talent possible, capacités
apprises et codées, sans doublon, objet codé, nature, sexe, répartition, source citée.

`pnpm op-sets:analyze` (plan 082 étape 3) vérifie :
- schema conforme
- pas de duplicate `id`
- kebab-case réversible
- liste des espèces sans set (information, pas une erreur)
- exit 0 si OK, 1 si malformé

Le script **ne bloque pas** sur IDs non implémentés Champions (gap analysis = but).

## Hors scope

- Loader runtime → plan 084
- "Apply set" UI builder → plan 085
- VGC / Doubles / Random Battles → singles only
