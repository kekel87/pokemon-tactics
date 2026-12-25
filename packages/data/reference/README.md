# Pokemon Reference Knowledge Base

Base de connaissance Pokemon exhaustive (Gen 1-9, 1025 especes + 308 formes),
**alignee Pokemon Champions** (valeurs par-dessus Showdown Gen 9).

**Source de verite** : Pokemon Champions. Valeurs Gen 9 classiques utilisees comme base.

**Dernière generation** : 2026-04-15
**Sources** :
- Pokemon Showdown Gen 9 (base : stats, moves, learnsets, abilities, items)
- Pokemon Showdown mod `champions` (override : moves, learnsets, abilities)
- PokeAPI v2 (noms FR, flavor text, metadata)

Voir le graphe de mémoire (entités `maj-donnees`) pour le processus de MAJ.

## Contenu

| Fichier | Entrees | Taille | Description |
|---------|---------|--------|-------------|
| `pokemon.json` | 1025 especes + 308 formes | 3.6 MB | Stats, types, abilities, learnsets (latest gen), evolutions, flavor text EN/FR ; une forme nommée dans `scripts/form-names.ts` a aussi noms, learnset, sexe et évolution |
| `level-up-moves.json` | 1025 especes | 0.5 MB | Capacités par niveau du dernier jeu de la génération la plus récente de l'espèce, avant l'override Champions, qui les vide ; niveau 0 = à l'évolution. Lu par l'Aventure |
| `adventure-forms.json` | 94 formes | 0.05 MB | Le même relevé pour chaque forme jouable (`rattata-alola`), avec son expérience de base ; écrit par `scripts/build-adventure-forms.ts` depuis les CSV de PokeAPI |
| `moves.json` | 850 moves | 0.9 MB | Power, accuracy, PP, flags, target, secondary effects, descriptions EN/FR |
| `abilities.json` | 311 abilities | 0.2 MB | Descriptions EN/FR, generation |
| `items.json` | 948 items | 0.5 MB | Category, descriptions EN/FR, fling, price |
| `type-chart.json` | 18 types | 7 KB | Table 18x18 (attacker x defender = multiplier) |
| `champions-status.json` | 3 statuts | < 1 KB | Règles Champions pour paralysie / gel / sommeil (consommé par le core plan 057) |
| `indexes/` | 19 fichiers | 1.2 MB | Index inverses pour requetes rapides |

**Total** : ~6.4 MB (reference) + ~1.2 MB (indexes)

## Index disponibles

### Moves (9)
- `moves-by-type.json` — par type d'attaque
- `moves-by-category.json` — physical / special / status
- `moves-by-flag.json` — sound, contact, bullet, punch, etc.
- `moves-by-target.json` — normal, allAdjacent, self, etc.
- `moves-by-secondary-status.json` — burn, paralysis, sleep, etc.
- `moves-by-stat-change.json` — atk+1, def-1, spe+2, etc.
- `moves-by-power-bracket.json` — status, 1-40, 41-70, 71-90, 91-110, 111+
- `moves-by-priority.json` — +4, +1, 0, -1, -6, etc.
- `moves-by-generation.json` — par generation d'introduction

### Pokemon (8)
- `pokemon-by-type.json` — par type (inclut les formes)
- `pokemon-by-ability.json` — par ability
- `pokemon-by-move.json` — **learnset inverse** : pour un move, qui l'apprend
- `pokemon-by-generation.json` — par generation d'introduction
- `pokemon-by-flag.json` — legendary, mythical, ultraBeast, paradox
- `pokemon-by-top-stat.json` — par stat dominant (hp, atk, def, spa, spd, spe)
- `pokemon-by-bst-bracket.json` — par bracket BST (<350, 350-450, 450-525, 525-600, 600+)
- `pokemon-with-mega.json` — liste des especes avec forme Mega

### Items & Abilities (2)
- `items-by-category.json` — berry, heldItem, mega-stone, etc.
- `abilities-by-flag.json` — breakable, ignorable, unsuppressable, uncopyable

## Exclusions

- **Gigantamax** : toutes les formes Gmax exclues
- **Z-Moves** : moves et Z-crystals exclus
- **Terastallisation** : Tera shards exclus
- **Sprites** : pas d'URLs de sprites (sauf `cry` pour l'audio)
- **Oeufs** : pas d'eggGroups, eggCycles, egg moves
- **Learnsets historiques** : latest gen only (Gen 9 SV), pas d'historique par jeu

Seule mecanique extra conservee : **Megaevolution**.

## Regenerer

```bash
pnpm data:update              # fetch + apply Champions + write
pnpm data:diff                # voir le diff humainement reviewable
```

Variantes :
- `pnpm data:update:fetch-only` : telecharger les sources sans transformer
- `pnpm data:update:skip-fetch` : utiliser le cache existant (rapide, ~3s)

Voir le graphe de mémoire (entités `maj-donnees`) pour le processus complet.

Le cache est dans `packages/data/.cache/` (gitignored). Premiere execution : ~5 min (fetches PokeAPI). Executions suivantes avec cache : ~3s.

## Schema des entites

Voir les exemples dans le plan 48 (graphe de mémoire, entité `plan-048`).
