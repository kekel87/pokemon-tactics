---
paths: packages/data/**
---

- Les IDs sont en kebab-case (`leech-seed`, pas `leechSeed`)
- Les noms francais et anglais sont obligatoires pour chaque Pokemon et move
- **Communication humain = noms FR officiels OBLIGATOIRES** (tableaux, menus, listes). JAMAIS l'ID EN seul. ID EN entre parentheses si precision technique. Source `names.fr` dans `reference/moves.json`. Regle dure CLAUDE.md, rappelee >10x.
- Les stats de base sont les stats officielles Pokemon (verifiables sur Bulbapedia/Showdown)
- Le roster couvre les Gen 1 à 9 (n° 1 à 1025, plans 256, 257 et 260 à 265 ; formes régionales et choisies en entrées à part, plan 314 en cours), sauf Zarbi et Queulorior, absents de Champions comme leur seule capacité (Puissance Cachée, Gribouille), et les espèces sans sprite PMDCollab (13 de la 5G, Némélios en 6G, plusieurs en 7G, 8G et 9G : plans 263 à 265)
- Avant de chercher des donnees Pokemon sur Showdown/Bulbapedia/PokeAPI, consulter `packages/data/reference/*.json` et `reference/indexes/` (knowledge base locale, voir `reference/README.md`)
- Les valeurs dans `reference/*.json` sont **alignees Pokemon Champions** (pas Gen 9 classique). Si un test asserte `pp === X`, verifier que X est la valeur Champions (voir moves.json).
- Ne jamais editer `reference/*.json` a la main. Regenerer via `pnpm data:update` (procedure : graphe, entités `maj-donnees`).
- Les statuts Champions (paralysie 12.5%, gel 25%/3t, sommeil sample([2,3,3])) sont dans `reference/champions-status.json` -- consomme par le core (plan 057).
